import { NextRequest, NextResponse } from 'next/server'
import connectToDatabase from '@/lib/db/mongoose'
import Evaluation from '@/models/Evaluation'
import Employee from '@/models/Employee'
import { sendApproverConfirmation } from '@/lib/email/sendApproverConfirmation'
import { randomBytes } from 'crypto'
import { sendEmployeeFeedbackEmail } from '@/lib/email/sendEmployeeFeedbackEmail'

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params
  await connectToDatabase()

  const employee = await Employee.findOne({
    'evaluators.approvers.approverToken': token,
  }).lean()
  if (!employee) return NextResponse.json({ error: 'Invalid token' }, { status: 404 })

  return NextResponse.json({ valid: true })
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params
  await connectToDatabase()

  const employee = await Employee.findOne({
    'evaluators.approvers.approverToken': token,
  })
  if (!employee) return NextResponse.json({ error: 'Invalid token' }, { status: 404 })

  let approver: any = null
  let evaluator: any = null
  for (const ev of employee.evaluators) {
    const found = ev.approvers?.find((a: any) => a.approverToken === token)
    if (found) { approver = found; evaluator = ev; break }
  }
  if (!approver || !evaluator) return NextResponse.json({ error: 'Invalid token' }, { status: 404 })

  const { approverComments, evaluationIds, additionalResponses } = await req.json()
  if (!approverComments?.trim()) {
    return NextResponse.json({ error: 'Comments are required' }, { status: 400 })
  }

  // Fetch submitted OR already-partially-approved evals for this evaluator
  const evaluationsToProcess = await Evaluation.find({
    _id:            { $in: evaluationIds }, 
    employeeId:     employee._id,
    evaluatorEmail: evaluator.email,
    status:         { $in: ['submitted', 'approved'] },
  })

  if (evaluationsToProcess.length === 0) {
    return NextResponse.json({ error: 'No evaluations found for this evaluator.' }, { status: 400 })
  }

  const now             = new Date()
  const totalApprovers  = evaluator.approvers?.length ?? 1
  // Approvers sorted by order (1-based); default order = their array index + 1
  const sortedApprovers: any[] = (evaluator.approvers ?? [])
    .map((a: any, i: number) => ({ ...a, order: a.order ?? i + 1 }))
    .sort((a: any, b: any) => a.order - b.order)

  const thisApproverOrder: number =
    sortedApprovers.find((a: any) => a.approverToken === token)?.order ?? 1

  for (const ev of evaluationsToProcess) {
    // Skip if this approver already approved this evaluation
    const alreadyApproved =
      ev.approvals?.some((a: any) => a.approverEmail === approver.email)

    if (alreadyApproved) continue

    // ── Sequential gate ──────────────────────────────────────────────────────
    // All approvers with order < thisApproverOrder must already be in ev.approvals
    const predecessors = sortedApprovers.filter((a: any) => a.order < thisApproverOrder)
    const allPredecessorsDone = predecessors.every((pred: any) =>
      ev.approvals?.some((a: any) => a.approverEmail === pred.email)
    )
    if (!allPredecessorsDone) {
      return NextResponse.json(
        { error: 'A previous approver has not yet approved this evaluation. Please wait for them to approve first.' },
        { status: 403 }
      )
    }
    // ────────────────────────────────────────────────────────────────────────

    const existingApprovalCount = ev.approvals?.length ?? 0
    const newApprovalCount      = existingApprovalCount + 1
    // Mark fully approved only when all approvers have approved
    const newStatus = newApprovalCount >= totalApprovers ? 'approved' : ev.status

    await Evaluation.findByIdAndUpdate(ev._id, {
      $push: {
        approvals: {
          approverName:     approver.name,
          approverEmail:    approver.email,
          approverComments: approverComments.trim(),
          approvedAt:       now,
          // 180-day only
          ...(ev.period === 180 && additionalResponses ? { additionalResponses } : {}),
        },
      },
      $set: {
        status: newStatus,
        ...(newStatus === 'approved' ? {
          approvedAt:       now,
        } : {}),
      },
    })
  }

  // Confirmation email to this approver
  await Promise.allSettled(
    evaluationsToProcess.map(ev =>
      sendApproverConfirmation({
        to:            approver.email,
        approverName:  approver.name,
        employeeName:  employee.name,
        employeeCode:  employee.employeeCode,
        evaluatorName: evaluator.name ?? evaluator.email,
        period:        ev.period,
        comments:      approverComments.trim(),
        approvedAt:    now,
      }).catch(err => console.error(`[Approver Confirmation] period=${ev.period} failed:`, err))
    )
  )

  // Employee feedback email — only after ALL approvers have approved
  const fullyApprovedEvals = await Evaluation.find({
    employeeId:     employee._id,
    evaluatorEmail: evaluator.email,
    status:         'approved',
  })

  for (const ev of fullyApprovedEvals) {
  if (!employee.employeeEmail) continue

  // Re-fetch fresh so approvals[] is up-to-date after the push above
  const freshEv = await Evaluation.findById(ev._id).lean() as any
  const freshApprovals = freshEv?.approvals ?? []

  // Only send when ALL approvers have submitted (approvals count matches totalApprovers)
  if (freshApprovals.length < totalApprovers) continue

  // Deduplicate: if a feedback token already exists AND all approvers were
  // already recorded when it was issued, skip re-send
  const alreadyHasToken = await Evaluation.findOne({
    _id:                   ev._id,
    employeeFeedbackToken: { $exists: true, $ne: null },
  }).lean() as any

  if (alreadyHasToken) {
    // Token exists — check if approvals count has grown since last send
    // (i.e. this is the final approver completing the chain)
    const previousApprovalCount = alreadyHasToken.approvals?.length ?? 0
    if (previousApprovalCount >= totalApprovers) continue  // already sent with full approvals
    // Otherwise fall through to re-send with complete approvals
  }

  const feedbackToken = alreadyHasToken?.employeeFeedbackToken || randomBytes(32).toString('hex')
  if (!alreadyHasToken) {
    await Evaluation.findByIdAndUpdate(ev._id, { employeeFeedbackToken: feedbackToken })
  }

  sendEmployeeFeedbackEmail({
    employeeName:     employee.name,
    employeeEmail:    employee.employeeEmail,
    employeeCode:     employee.employeeCode,
    period:           ev.period as 30 | 60 | 90,
    evaluatorName:    evaluator.name ?? evaluator.email,
    scores:           ev.scores,
    approverName:     freshApprovals[freshApprovals.length - 1]?.approverName ?? approver.name,
    approverComments: freshApprovals[freshApprovals.length - 1]?.approverComments ?? approverComments.trim(),
    approvals:        freshApprovals,
    feedbackToken,
    baseUrl,
  }).catch(err =>
    console.error(`[Employee Feedback Email] period=${ev.period} failed:`, err)
  )
}

  return NextResponse.json({ success: true })
}