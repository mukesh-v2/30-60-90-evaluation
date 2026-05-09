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

  // Find submitted evaluations for this evaluator
  const evaluationsToApprove = await Evaluation.find({
    employeeId:     employee._id,
    evaluatorEmail: evaluator.email,
    status:         'submitted',
  })

  if (evaluationsToApprove.length === 0) {
    return NextResponse.json({ error: 'No submitted evaluations found, or already approved.' }, { status: 400 })
  }

  const now = new Date()

  for (const ev of evaluationsToApprove) {
    // Guard: skip if this approver already approved this evaluation
    const alreadyApproved =
      ev.approvals?.some((a: any) => a.approverEmail === approver.email) ||
      ev.approverEmail === approver.email // legacy flat field check

    if (alreadyApproved) continue

    // Push into approvals array
    await Evaluation.findByIdAndUpdate(ev._id, {
      $push: {
        approvals: {
          approverName:     approver.name,
          approverEmail:    approver.email,
          approverComments: approverComments.trim(),
          approvedAt:       now,
        },
      },
      // Set status to approved (first approver wins — subsequent approvers add to array but status stays approved)
      $set: {
        status:    'approved',
        approvedAt: now, // also set legacy field for backward compat
        approverEmail:    approver.email,
        approverComments: approverComments.trim(),
      },
    })
  }

  // Re-fetch to get updated docs for email sending
  const approvedEvals = await Evaluation.find({
    employeeId:     employee._id,
    evaluatorEmail: evaluator.email,
    status:         'approved',
  })

  await Promise.allSettled(
    approvedEvals.map(ev =>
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

  // Send employee feedback email (only once per period, unchanged logic)
  for (const ev of evaluationsToApprove) {
    const alreadyHasToken = await Evaluation.findOne({
      employeeId:           employee._id,
      period:               ev.period,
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