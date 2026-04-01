import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import { sendApproverEmail } from '@/lib/email/sendApproverEmail'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ employeeId: string }> }
) {
  const { employeeId } = await params
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await connectToDatabase()
  const { evaluatorEmail, period } = await req.json()

  const employee = await Employee.findById(employeeId)
  if (!employee) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const evaluator = employee.evaluators.find(
    (ev: any) => ev.email.toLowerCase() === evaluatorEmail.toLowerCase()
  )
  if (!evaluator) return NextResponse.json({ error: 'Evaluator not found' }, { status: 404 })

  const evaluation = await Evaluation.findOne({
    employeeId,
    evaluatorEmail,
    period,
    status: { $in: ['submitted', 'approved'] },
  })
  if (!evaluation) {
    return NextResponse.json({ error: 'No submitted evaluation found' }, { status: 400 })
  }

  const approvers: any[] = evaluator.approvers ?? []
  if (approvers.length === 0) {
    return NextResponse.json({ error: 'No approvers configured for this evaluator' }, { status: 400 })
  }

  if (employee.exited) {
  return NextResponse.json(
    { error: 'Cannot send reminders for an exited employee.' },
    { status: 400 }
  )
}

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'

  const results = await Promise.allSettled(
    approvers.map((approver: any) =>
      sendApproverEmail({
        to:            approver.email,
        approverName:  approver.name,
        employeeName:  employee.name,
        employeeCode:  employee.employeeCode,
        evaluatorName: evaluator.name ?? evaluator.email,
        period,
        approverToken: approver.approverToken,
        baseUrl,
      })
    )
  )

  const failed = results.filter(r => r.status === 'rejected')
  if (failed.length > 0) {
    console.error('Some approver reminder emails failed:', failed)
  }

  return NextResponse.json({
    sent:   results.length - failed.length,
    failed: failed.length,
  })
}