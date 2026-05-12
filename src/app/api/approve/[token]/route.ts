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

  const { approverComments } = await req.json()

  if (!approverComments?.trim()) {
    return NextResponse.json({ error: 'Comments are required' }, { status: 400 })
  }

  // ── Fetch submitted OR already-approved evals for this evaluator ──────────
  // We include 'approved' so that a second approver can still add their entry
  // even after the first approver already flipped the status.
  const evaluationsToProcess = await Evaluation.find({
    employeeId:     employee._id,
    evaluatorEmail: evaluator.email,
    status:         { $in: ['submitted', 'approved'] },
  })

  if (evaluationsToProcess.length === 0) {
    return NextResponse.json({ error: 'No evaluations found for this evaluator.' }, { status: 400 })
  }

  const now = new Date()
  // Total approvers configured for this evaluator
  const totalApprovers: number = evaluator.approvers?.length ?? 1

  for (const ev of evaluationsToProcess) {
    // Skip if this specific approver has already approved this evaluation
    const alreadyApproved =
      ev.approvals?.some((a: any) => a.approverEmail === approver.email) ||
      ev.approverEmail === approver.email // legacy flat field check

    if (alreadyApproved) continue

    // Build the new approvals array after this push
    const existingApprovals = ev.approvals ?? []
    const newApprovalCount  = existingApprovals.length + 1

    // Only mark as 'approved' once ALL configured approvers have approved
    const newStatus = newApprovalCount >= totalApprovers ? 'approved' : ev.status

    await Evaluation.findByIdAndUpdate(ev._id, {
      $push: {
        approvals: {
          approverName:     approver.name,
          approverEmail:    approver.email,
          approverComments: approverComments.trim(),
          approvedAt:       now,
        },
      },
      $set: {
        status:           newStatus,
        // Legacy flat fields — set only when fully approved, for backward compat
        ...(newStatus === 'approved' ? {
          approvedAt:       now,
          approverEmail:    approver.email,
          approverComments: approverComments.trim(),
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

  // ── Employee feedback email — only after ALL approvers have approved ───────
  const fullyApprovedEvals = await Evaluation.find({
    employeeId:     employee._id,
    evaluatorEmail: evaluator.email,
    status:         'approved',
  })

  for (const ev of fullyApprovedEvals) {
    const alreadyHasToken = await Evaluation.findOne({
      employeeId:            employee._id,
      period:                ev.period,
      employeeFeedbackToken: { $exists: true, $ne: null },
    })
    if (alreadyHasToken) continue
    if (!employee.employeeEmail) continue

    const feedbackToken = randomBytes(32).toString('hex')
    await Evaluation.findByIdAndUpdate(ev._id, { employeeFeedbackToken: feedbackToken })

    sendEmployeeFeedbackEmail({
      employeeName:     employee.name,
      employeeEmail:    employee.employeeEmail,
      employeeCode:     employee.employeeCode,
      period:           ev.period as 30 | 60 | 90,
      evaluatorName:    evaluator.name ?? evaluator.email,
      scores:           ev.scores,
      approverName:     approver.name,
      approverComments: approverComments.trim(),
      feedbackToken,
      baseUrl,
    }).catch(err =>
      console.error(`[Employee Feedback Email] period=${ev.period} failed:`, err)
    )
  }

  return NextResponse.json({ success: true })
}