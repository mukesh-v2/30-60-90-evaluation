import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import EmailLog from '@/models/EmailLog'
import { randomBytes } from 'crypto'
import { sendHRDecisionEmail } from '@/lib/email/sendHRDecisionEmail'

type Decision = 'continue_probation' | 'discontinue_services' | 'exceeds_expectations'

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ employeeId: string }> }
) {
  const { employeeId } = await params

  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await connectToDatabase()
  const employee = await Employee.findById(employeeId).lean()
  if (!employee) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const evaluations = await Evaluation.find({ employeeId }).lean()
  const emailLogs   = await EmailLog.find({ employeeId }).lean()

  return NextResponse.json({ employee, evaluations, emailLogs })
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ employeeId: string }> }
) {
  const { employeeId } = await params
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await connectToDatabase()
  const body = await req.json()

  // ── Handle evaluator removal: delete orphaned evaluations ──
  if (Array.isArray(body.evaluators)) {
  const existing      = await Employee.findById(employeeId).select('evaluators').lean()
  const existingEvs: any[] = (existing as any)?.evaluators ?? []

  // Handle removed evaluators → delete their evaluations
  const existingEmails = existingEvs.map((ev: any) => ev.email.toLowerCase())
  const incomingEmails = body.evaluators.map((ev: any) => ev.email.toLowerCase().trim())
  const removedEmails  = existingEmails.filter((e: string) => !incomingEmails.includes(e))
  if (removedEmails.length > 0) {
    await Evaluation.deleteMany({ employeeId, evaluatorEmail: { $in: removedEmails } })
  }

  body.evaluators = body.evaluators.map((ev: any) => {
    const normalizedEmail = ev.email.toLowerCase().trim()

    // Find existing evaluator to preserve their tokens
    const existingEv = existingEvs.find(
      (e: any) => e.email.toLowerCase() === normalizedEmail
    )

    // Preserve or generate evaluator tokens
    const token30 = ev.token30 || existingEv?.token30 || randomBytes(16).toString('hex')
    const token60 = ev.token60 || existingEv?.token60 || randomBytes(16).toString('hex')
    const token90 = ev.token90 || existingEv?.token90 || randomBytes(16).toString('hex')

    // Preserve or generate approver tokens per evaluator
    const existingApprovers: any[] = existingEv?.approvers ?? []
    const approvers = ((ev.approvers ?? []) as any[]).map((ap: any, idx: number) => {
  const normalizedApEmail = ap.email.toLowerCase().trim()
  const existingAp = existingApprovers.find(
    (a: any) => a.email.toLowerCase() === normalizedApEmail
  )
  return {
    name:          ap.name.trim(),
    email:         normalizedApEmail,
    approverToken: existingAp?.approverToken || randomBytes(32).toString('hex'),
    order:         ap.order ?? idx + 1,
  }
})

    return { name: ev.name.trim(), email: normalizedEmail, token30, token60, token90, approvers }
  })
}

  const allowed = [
  'name',  'employeeEmail','employeeCode', 'department', 'joiningDate',
  'trainerName', 'leavesAvailed', 'lateMarks',
  'evalDate30', 'evalDate60', 'evalDate90', 'evaluators',
  'designation', 'sectionIncharge', 'experience', 'buddy',
  'hrDecision', 'hrRemarks',
  'exited', 'exitDate',
]

const sendDecisionEmail = body.sendDecisionEmail === true

  const normalizeMonthly = (val: any) => {
    if (!val || typeof val !== 'object') {
      return { month1: 0, month2: 0, month3: 0, total: typeof val === 'number' ? val : 0, remark: '' }
    }
    return {
      month1: Number(val.month1) || 0,
      month2: Number(val.month2) || 0,
      month3: Number(val.month3) || 0,
      total:  Number(val.total)  || 0,
      remark: val.remark ?? '',
    }
  }

  const updates: Record<string, unknown> = {}
  for (const key of allowed) {
    if (body[key] === undefined) continue
    if (['joiningDate', 'evalDate30', 'evalDate60', 'evalDate90', 'exitDate'].includes(key) && body[key]) {
      updates[key] = new Date(body[key])
    } else if (key === 'leavesAvailed') {
      updates[key] = normalizeMonthly(body[key])
    } else if (key === 'lateMarks') {
      updates[key] = normalizeMonthly(body[key])
    } else {
      updates[key] = body[key]
    }
  }

  try {
    const employee = await Employee.findByIdAndUpdate(employeeId, updates, { new: true })
    if (!employee) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      if (sendDecisionEmail && updates.hrDecision && employee.employeeEmail) {
        // Fetch all submitted/approved evaluations for this employee
        const evals = await Evaluation.find({
          employeeId: employee._id,
          status: { $in: ['submitted', 'approved'] },
        }).lean()
      
        // Build evaluator name map
        const nameMap: Record<string, string> = {}
        employee.evaluators.forEach((ev: any) => {
          nameMap[ev.email.toLowerCase()] = ev.name
        })
      
        const evaluationSummaries = evals.map((ev: any) => {
          // Find the matching evaluator entry on the employee document
          const evaluatorEntry = employee.evaluators.find(
            (e: any) => e.email.toLowerCase() === ev.evaluatorEmail?.toLowerCase()
          )
        
          // Pick first approver's name (evaluators can have multiple approvers)
          const approverName = evaluatorEntry?.approvers?.[0]?.name ?? undefined
        
          return {
            period:                       ev.period as 30 | 60 | 90,
            evaluatorName:                nameMap[ev.evaluatorEmail?.toLowerCase()] ?? ev.evaluatorEmail,
            approverName,                                         // ← NEW: approver name shown in email
            scores:                       ev.scores ?? [],
            approverComments:             ev.approverComments ?? '',
            employeeFeedback:             ev.employeeFeedback ?? '',             // ← NEW
            employeeFeedbackSubmittedAt:  ev.employeeFeedbackSubmittedAt        // ← NEW
                                            ? String(ev.employeeFeedbackSubmittedAt)
                                            : undefined,
          }
        })
      
        sendHRDecisionEmail({
          employeeName:  employee.name,
          employeeEmail: employee.employeeEmail,
          employeeCode:  employee.employeeCode,
          department:    employee.department,
          designation:   employee.designation ?? '',
          hrDecision:    updates.hrDecision as Decision,
          hrRemarks:     employee.hrRemarks,
          evaluations:   evaluationSummaries,   // ← pass all periods
        }).catch(err => console.error('[HR Decision Email] Failed:', err))
      }
    return NextResponse.json({ employee })
  } catch (error: any) {
    if (error.code === 11000) {
      return NextResponse.json({ error: 'Employee code already in use' }, { status: 409 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(
  _: NextRequest,
  { params }: { params: Promise<{ employeeId: string }> }
) {
  const { employeeId } = await params

  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await connectToDatabase()
  await Employee.findByIdAndDelete(employeeId)
  await Evaluation.deleteMany({ employeeId })
  await EmailLog.deleteMany({ employeeId })

  return NextResponse.json({ message: 'Employee and all related data deleted' })
}