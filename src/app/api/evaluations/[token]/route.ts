import { NextRequest, NextResponse } from 'next/server'
import connectToDatabase from '@/lib/db/mongoose'
import Evaluation from '@/models/Evaluation'
import Employee from '@/models/Employee'
import { sendApproverEmail } from '@/lib/email/sendApproverEmail'
import { sendEvaluatorConfirmation } from '@/lib/email/sendEvaluatorConfirmation'

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params
  await connectToDatabase()

  // Look up token on Employee, NOT on Evaluation
  const employee = await Employee.findOne({
    $or: [
      { 'evaluators.token30': token },
      { 'evaluators.token60': token },
      { 'evaluators.token90': token },
    ],
  }).lean()

  if (!employee) {
    return NextResponse.json({ error: 'Invalid or expired link' }, { status: 404 })
  }

  const emp = employee as any

  const evaluator = emp.evaluators?.find(
    (ev: any) => ev.token30 === token || ev.token60 === token || ev.token90 === token
  )

  const period: 30 | 60 | 90 =
    evaluator?.token30 === token ? 30 :
    evaluator?.token60 === token ? 60 : 90

  // Check if already submitted
  const existing = await Evaluation.findOne({
    employeeId:     emp._id,
    evaluatorEmail: evaluator?.email ?? '',
    period,
    status:         'submitted',
  })

  if (existing) {
    return NextResponse.json({ alreadySubmitted: true, submittedAt: existing.submittedAt })
  }

  return NextResponse.json({
    evaluation: { period },
    employee: {
      name:            emp.name,
      employeeCode:    emp.employeeCode,
      designation:     emp.designation     ?? '',
      department:      emp.department,
      sectionIncharge: emp.sectionIncharge  ?? '',
      joiningDate:     emp.joiningDate,
      trainerName:     emp.trainerName,
      buddy:           emp.buddy            ?? '',
      experience:      emp.experience       ?? '',
    },
  })
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params
  await connectToDatabase()

  const employee = await Employee.findOne({
    $or: [
      { 'evaluators.token30': token },
      { 'evaluators.token60': token },
      { 'evaluators.token90': token },
    ],
  })

  if (!employee) return NextResponse.json({ error: 'Invalid token' }, { status: 404 })

  const evaluator = employee.evaluators.find(
    (ev: any) => ev.token30 === token || ev.token60 === token || ev.token90 === token
  )

  const period: 30 | 60 | 90 =
    evaluator?.token30 === token ? 30 :
    evaluator?.token60 === token ? 60 : 90

  const existing = await Evaluation.findOne({
    employeeId:     employee._id,
    evaluatorEmail: evaluator?.email ?? '',
    period,
    status:         'submitted',
  })
  if (existing) return NextResponse.json({ error: 'Already submitted' }, { status: 409 })

  const body = await req.json()
  const { scores } = body

  await Evaluation.findOneAndUpdate(
    { employeeId: employee._id, evaluatorEmail: evaluator?.email ?? '', period },
    {
      scores,
      reviewDate:  new Date(),
      status:      'submitted',
      submittedAt: new Date(),
    },
    { upsert: true, new: true }
  )

  await sendEvaluatorConfirmation({
  to:            evaluator?.email ?? '',
  evaluatorName: evaluator?.name ?? evaluator?.email ?? '',
  employeeName:  employee?.name ?? '',
  employeeCode:  employee?.employeeCode ?? '',
  period,
  scores,
  submittedAt:   new Date(),
}).catch(err => console.error('[Evaluator Confirmation] Failed:', err))

  const evaluatorWithApprovers = employee.evaluators.find(
  (ev: any) => ev.token30 === token || ev.token60 === token || ev.token90 === token
)

if (evaluatorWithApprovers?.approvers && evaluatorWithApprovers.approvers.length > 0) {
  console.log(`[Approver Email] Found ${evaluatorWithApprovers.approvers.length} approver(s) for evaluator ${evaluatorWithApprovers.email}`)
  
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'
  const results = await Promise.allSettled(
    evaluatorWithApprovers.approvers.map((approver: any) => {
      console.log(`[Approver Email] Sending to: ${approver.email}, token: ${approver.approverToken ? '✅ present' : '❌ MISSING'}`)
      return sendApproverEmail({
        to:            approver.email,
        approverName:  approver.name,
        employeeName:  employee.name,
        employeeCode:  employee.employeeCode,
        evaluatorName: evaluatorWithApprovers.name ?? evaluatorWithApprovers.email,
        period,
        approverToken: approver.approverToken,
        baseUrl,
      })
    })
  )

  results.forEach((result, i) => {
    if (result.status === 'rejected') {
      console.error(`[Approver Email] ❌ Failed for approver[${i}]:`, result.reason)
    } else {
      console.log(`[Approver Email] ✅ Sent successfully to approver[${i}]`)
    }
  })
} else {
  console.warn(`[Approver Email] ⚠️ No approvers found on evaluator. evaluatorWithApprovers:`, JSON.stringify(evaluatorWithApprovers))
}

  return NextResponse.json({ success: true })
}