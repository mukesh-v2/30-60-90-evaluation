import { NextRequest, NextResponse } from 'next/server'
import connectToDatabase from '@/lib/db/mongoose'
import Evaluation from '@/models/Evaluation'
import Employee from '@/models/Employee'
import { sendApproverConfirmation } from '@/lib/email/sendApproverConfirmation'

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params
  await connectToDatabase()

  const employee = await Employee.findOne({
    'evaluators.approvers.approverToken': token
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

  // Validate token belongs to an approver
  const employee = await Employee.findOne({
  'evaluators.approvers.approverToken': token   // ← updated path
})
if (!employee) return NextResponse.json({ error: 'Invalid token' }, { status: 404 })

    let approver: any = null
    let evaluator: any = null
 for (const ev of employee.evaluators) {
    const found = ev.approvers?.find((a: any) => a.approverToken === token)
    if (found) {
      approver  = found
      evaluator = ev    // ← was never set before
      break
    }
  }

  if (!approver || !evaluator) return NextResponse.json({ error: 'Invalid token' }, { status: 404 })

  const { approverEmail, approverComments, evaluationIds: requestedEvaluationIds } = await req.json()

  if (!approverComments?.trim()) {
    return NextResponse.json({ error: 'Comments are required' }, { status: 400 })
  }

  if (!requestedEvaluationIds?.length) {
    return NextResponse.json({ error: 'No evaluations to approve' }, { status: 400 })
  }

  const evaluationsToApprove = await Evaluation.find({
    employeeId:     employee._id,
    evaluatorEmail: evaluator.email,
    status:         'submitted',
  })

  if (evaluationsToApprove.length === 0) {
    return NextResponse.json({ error: 'No submitted evaluations found for this evaluator' }, { status: 400 })
  }

  const evaluationIds = evaluationsToApprove.map(e => e._id)
  // Update all specified evaluations to approved
  await Evaluation.updateMany(
    {
      _id:        { $in: evaluationIds },
      employeeId: employee._id,
      status:     'submitted',
    },
    {
      $set: {
        status:           'approved',
        approverEmail:    approver?.email ?? approverEmail,
        approverComments: approverComments.trim(),
        approvedAt:       new Date(),
      },
    }
  )

  await Promise.allSettled(
    evaluationsToApprove.map(ev =>
      sendApproverConfirmation({
        to:            approver.email,
        approverName:  approver.name,
        employeeName:  employee.name,
        employeeCode:  employee.employeeCode,
        evaluatorName: evaluator.name ?? evaluator.email,
        period:        ev.period,           // ← was undefined before
        comments:      approverComments.trim(),
        approvedAt:    new Date(),
      }).catch(err => console.error(`[Approver Confirmation] period=${ev.period} failed:`, err))
    )
  )
  return NextResponse.json({ success: true })
}