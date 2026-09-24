import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import EmailLog from '@/models/EmailLog'
import { randomBytes } from 'crypto'
import { sendHRDecisionEmail } from '@/lib/email/sendHRDecisionEmail'
import { sendHRDecision180Email } from '@/lib/email/sendHRDecision180Email'

type Decision = 'continue_probation' | 'discontinue_services' | 'exceeds_expectations'
type Decision180 = 'confirm_employment' | 'extend_probation' | 'discontinue_services'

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
  const existing      = await Employee.findById(employeeId).select('evaluators skippedPeriods').lean()
  const existingEvs: any[] = (existing as any)?.evaluators ?? []

  // Handle removed evaluators → delete their evaluations
  const existingEmails = existingEvs.map((ev: any) => ev.email.toLowerCase())
  const incomingEmails = body.evaluators.map((ev: any) => ev.email.toLowerCase().trim())
  const removedEmails  = existingEmails.filter((e: string) => !incomingEmails.includes(e))
  if (removedEmails.length > 0) {
    await Evaluation.deleteMany({ employeeId, evaluatorEmail: { $in: removedEmails } })
  }

  // Handle newly added evaluators (including an edited email, which looks like a
  // remove + add) → create the pending evaluation records they'll need, same as
  // at employee creation, so reminders can be sent right away instead of 404ing.
  const addedEmails = incomingEmails.filter((e: string) => !existingEmails.includes(e))
  const skippedForNewEvals: number[] = Array.isArray(body.skippedPeriods)
    ? body.skippedPeriods
    : ((existing as any)?.skippedPeriods ?? [])

  body.evaluators = body.evaluators.map((ev: any) => {
    const normalizedEmail = ev.email.toLowerCase().trim()

    // Find existing evaluator to preserve their tokens
    const existingEv = existingEvs.find(
      (e: any) => e.email.toLowerCase() === normalizedEmail
    )

    // Preserve or generate evaluator tokens
    const token30  = ev.token30  || existingEv?.token30  || randomBytes(16).toString('hex')
    const token60  = ev.token60  || existingEv?.token60  || randomBytes(16).toString('hex')
    const token90  = ev.token90  || existingEv?.token90  || randomBytes(16).toString('hex')
    const token180 = ev.token180 || existingEv?.token180 || randomBytes(16).toString('hex')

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

    return { name: ev.name.trim(), email: normalizedEmail, token30, token60, token90, token180, approvers }
  })

  if (addedEmails.length > 0) {
    const periods = [30, 60, 90, 180] as const
    const bulkOps = addedEmails.flatMap((email: string) =>
      periods
        .filter(period => !skippedForNewEvals.includes(period))
        .map(period => ({
          updateOne: {
            filter: { employeeId, evaluatorEmail: email, period },
            update: { $setOnInsert: { employeeId, evaluatorEmail: email, period, status: 'pending' } },
            upsert: true,
          },
        }))
    )
    if (bulkOps.length > 0) await Evaluation.bulkWrite(bulkOps)
  }
}

  const allowed = [
  'name',  'employeeEmail','employeeCode', 'department', 'joiningDate',
  'trainerName', 'leavesAvailed', 'lateMarks',
  'evalDate30', 'evalDate60', 'evalDate90', 'evalDate180', 'evaluators',
  'designation', 'sectionIncharge', 'experience', 'buddy', 'buddyContact',
  'hrDecision', 'hrRemarks', 'hrDecision180', 'hrRemarks180',
  'confirmationDate', 'extensionPeriod', 'revisedReviewDate',
  'focusAreas', 'specificExpectations', 'personalNote180',
  'skippedPeriods',
  'exited', 'exitDate',
]

const sendDecisionEmail = body.sendDecisionEmail === true
const sendDecisionEmail180 = body.sendDecisionEmail180 === true

  const normalizeMonthly = (val: any) => {
    if (!val || typeof val !== 'object') {
      return { month1: 0, month2: 0, month3: 0, month4: 0, month5: 0, month6: 0, total: typeof val === 'number' ? val : 0, remark: '' }
    }
    return {
      month1: Number(val.month1) || 0,
      month2: Number(val.month2) || 0,
      month3: Number(val.month3) || 0,
      month4: Number(val.month4) || 0,
      month5: Number(val.month5) || 0,
      month6: Number(val.month6) || 0,
      total:  Number(val.total)  || 0,
      remark: val.remark ?? '',
    }
  }

  const updates: Record<string, unknown> = {}
  for (const key of allowed) {
    if (body[key] === undefined) continue
    if (['joiningDate', 'evalDate30', 'evalDate60', 'evalDate90', 'evalDate180', 'exitDate', 'confirmationDate', 'revisedReviewDate'].includes(key) && body[key]) {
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

// Sort approvals by approvedAt so they render in order
const sortedApprovals = [...(ev.approvals ?? [])].sort((a: any, b: any) =>
  a.approvedAt && b.approvedAt
    ? new Date(a.approvedAt).getTime() - new Date(b.approvedAt).getTime()
    : 0
)

return {
  period:                       ev.period as 30 | 60 | 90 | 180,
  evaluatorName:                nameMap[ev.evaluatorEmail?.toLowerCase()] ?? ev.evaluatorEmail,
  approvals:                    sortedApprovals,          // ← pass full approvals array
  scores:                       ev.scores ?? [],
  employeeFeedback:             ev.employeeFeedback ?? '',
  employeeFeedbackSubmittedAt:  ev.employeeFeedbackSubmittedAt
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

      if (sendDecisionEmail180 && updates.hrDecision180 && employee.employeeEmail) {
        const hrName = (session.user as any)?.name || 'Gayathri Rao'

        sendHRDecision180Email({
          employeeName: employee.name,
          employeeEmail: employee.employeeEmail,
          role:          employee.designation ?? '',
          hrName,
          decision:      updates.hrDecision180 as Decision180,
          dateOfJoining: employee.joiningDate.toISOString(),
          confirmationDate:     employee.confirmationDate ? employee.confirmationDate.toISOString() : undefined,
          extensionPeriod:      employee.extensionPeriod,
          revisedReviewDate:    employee.revisedReviewDate ? employee.revisedReviewDate.toISOString() : undefined,
          focusAreas:           employee.focusAreas,
          specificExpectations: employee.specificExpectations,
          lastWorkingDate:      employee.exitDate ? employee.exitDate.toISOString() : undefined,
          personalNote:         employee.personalNote180,
        }).catch(err => console.error('[HR Decision 180 Email] Failed:', err))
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
  if ((session.user as any).role !== 'superadmin') {
    return NextResponse.json({ error: 'Forbidden — Super Admin access required' }, { status: 403 })
  }

  await connectToDatabase()
  const employee = await Employee.findByIdAndDelete(employeeId)
  if (!employee) return NextResponse.json({ error: 'Employee not found' }, { status: 404 })
  await Evaluation.deleteMany({ employeeId })
  await EmailLog.deleteMany({ employeeId })

  return NextResponse.json({ message: 'Employee and all related data deleted' })
}