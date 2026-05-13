import { NextRequest, NextResponse } from 'next/server'
import connectToDatabase from '@/lib/db/mongoose'
import Evaluation from '@/models/Evaluation'
import Employee from '@/models/Employee'
import { sendEmployeeFeedbackNotification } from '@/lib/email/sendEmployeeFeedbackNotification'

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params
  await connectToDatabase()

  const evaluation = await Evaluation.findOne({ employeeFeedbackToken: token })
  if (!evaluation) {
    return NextResponse.json({ error: 'Invalid or expired link' }, { status: 404 })
  }

  if (evaluation.employeeFeedbackSubmittedAt) {
    return NextResponse.json({ alreadySubmitted: true })
  }

  const employee = await Employee.findById(evaluation.employeeId).lean() as any
  if (!employee) {
    return NextResponse.json({ error: 'Employee not found' }, { status: 404 })
  }

  const evaluator = employee.evaluators?.find(
    (ev: any) => ev.email === evaluation.evaluatorEmail
  )

  return NextResponse.json({
    period:           evaluation.period,
    employeeName:     employee.name,
    employeeCode:     employee.employeeCode,
    evaluatorName:    evaluator?.name ?? evaluation.evaluatorEmail,
    evaluatorEmail:   evaluation.evaluatorEmail,          // ← NEW
    scores:           evaluation.scores ?? [],
    approverName:     evaluation.approverEmail ?? '',
    approverComments: evaluation.approverComments ?? '',
    approvals:        evaluation.approvals ?? [],   
    reviewDate:       evaluation.reviewDate ?? null,       // ← NEW
    submittedAt:      evaluation.submittedAt ?? null,      // ← NEW
    approvedAt:       evaluation.approvedAt ?? null,       // ← NEW
  })
}

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ token: string }> }
  ) {
    const { token } = await params
    await connectToDatabase()
  
    const evaluation = await Evaluation.findOne({ employeeFeedbackToken: token })
    if (!evaluation) {
      return NextResponse.json({ error: 'Invalid or expired link' }, { status: 404 })
    }
  
    if (evaluation.employeeFeedbackSubmittedAt) {
      return NextResponse.json({ error: 'Feedback already submitted' }, { status: 409 })
    }
  
    const { feedback } = await req.json()
    if (!feedback?.trim()) {
      return NextResponse.json({ error: 'Feedback is required' }, { status: 400 })
    }
  
    await Evaluation.findByIdAndUpdate(evaluation._id, {
      employeeFeedback:            feedback.trim(),
      employeeFeedbackSubmittedAt: new Date(),
    })
  
    // ── Notify evaluator and approver ──────────────────────────────
    const employee = await Employee.findById(evaluation.employeeId)
  
    if (employee) {
      const evaluator = employee.evaluators?.find(
        (ev: any) => ev.email.toLowerCase() === evaluation.evaluatorEmail.toLowerCase()
      )
  
      const submittedAt = new Date()
      const basePayload = {
        employeeName: employee.name,
        employeeCode: employee.employeeCode,
        period:       evaluation.period as 30 | 60 | 90,
        feedback:     feedback.trim(),
        submittedAt,
      }
  
      const notifications: Promise<void>[] = []
  
      // Notify evaluator
      if (evaluator?.email) {
        notifications.push(
          sendEmployeeFeedbackNotification({
            ...basePayload,
            to:            evaluator.email,
            recipientName: evaluator.name ?? evaluator.email,
          }).catch(err => console.error('[Feedback Notification] Evaluator failed:', err))
        )
      }
  
      // Notify all approvers under this evaluator
      if (evaluator?.approvers?.length) {
        for (const approver of evaluator.approvers) {
          if (approver.email) {
            notifications.push(
              sendEmployeeFeedbackNotification({
                ...basePayload,
                to:            approver.email,
                recipientName: approver.name ?? approver.email,
              }).catch(err => console.error('[Feedback Notification] Approver failed:', err))
            )
          }
        }
      }
  
      await Promise.allSettled(notifications)
    }
  
    return NextResponse.json({ success: true })
  }
  