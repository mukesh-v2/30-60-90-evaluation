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

    const body = await req.json()
    const isPeriod180 = evaluation.period === 180

    let employeeFeedback180: {
      timelyFeedback: number; clearAndSpecific: number; clearExpectations: number
      approachable: number; recognisesGrowth: number; supportSuggestion: string
    } | undefined

    if (isPeriod180) {
      const { ratings, supportSuggestion } = body
      const keys = ['timelyFeedback', 'clearAndSpecific', 'clearExpectations', 'approachable', 'recognisesGrowth']
      const missing = keys.filter(k => !ratings?.[k] || Number(ratings[k]) < 1 || Number(ratings[k]) > 4)
      if (missing.length > 0) {
        return NextResponse.json({ error: 'Please rate all 5 questions before submitting.' }, { status: 400 })
      }
      employeeFeedback180 = {
        timelyFeedback:     Number(ratings.timelyFeedback),
        clearAndSpecific:   Number(ratings.clearAndSpecific),
        clearExpectations:  Number(ratings.clearExpectations),
        approachable:       Number(ratings.approachable),
        recognisesGrowth:   Number(ratings.recognisesGrowth),
        supportSuggestion:  (supportSuggestion ?? '').trim(),
      }
      await Evaluation.findByIdAndUpdate(evaluation._id, {
        employeeFeedback180,
        employeeFeedbackSubmittedAt: new Date(),
      })
    } else {
      const { feedback } = body
      if (!feedback?.trim()) {
        return NextResponse.json({ error: 'Feedback is required' }, { status: 400 })
      }
      await Evaluation.findByIdAndUpdate(evaluation._id, {
        employeeFeedback:            feedback.trim(),
        employeeFeedbackSubmittedAt: new Date(),
      })
    }

   // ── Notify HR via CC address only ──────────────────────────────
    const employee = await Employee.findById(evaluation.employeeId)

    if (employee && process.env.EMAIL_CC) {
      await sendEmployeeFeedbackNotification({
        employeeName: employee.name,
        employeeCode: employee.employeeCode,
        period:       evaluation.period as 30 | 60 | 90 | 180,
        feedback:     isPeriod180 ? undefined : body.feedback.trim(),
        employeeFeedback180,
        submittedAt:  new Date(),
        to:           process.env.EMAIL_CC,
        recipientName: 'HR Team',
      }).catch(err => console.error('[Feedback Notification] HR notification failed:', err))
    }

    return NextResponse.json({ success: true })
  }
  