import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import { generateEvaluatorTokens, generateApproverToken } from '@/lib/utils/tokenUtils'
import { addDays } from 'date-fns'
import { sendWelcomeEmail } from '@/lib/email/sendWelcomeEmail'

interface ApproverInput {
  name:  string
  email: string
}

interface EvaluatorInput {
  name:      string
  email:     string
  approvers?: ApproverInput[]
}

export interface CreateEmployeeInput {
  employeeCode:    string
  name:            string
  employeeEmail?:  string
  department:      string
  joiningDate:     string | Date
  trainerName:     string
  designation?:    string
  sectionIncharge?: string
  experience?:     string
  buddy?:          string
  buddyContact?:   string
  evaluators:      EvaluatorInput[]
  evalDate30?:     string | Date
  evalDate60?:     string | Date
  evalDate90?:     string | Date
  evalDate180?:    string | Date
  leavesAvailed?:  Record<string, unknown>
  lateMarks?:      Record<string, unknown>
  skippedPeriods?: number[]
}

const defaultMonthly = { month1: 0, month2: 0, month3: 0, month4: 0, month5: 0, month6: 0, total: 0, remark: '' }

// Shared by the single-employee route and the bulk-upload route so both create
// identical Employee + Evaluation docs and fire the same welcome email.
export async function createEmployeeRecord(input: CreateEmployeeInput) {
  const {
    employeeCode, name, employeeEmail, department, joiningDate,
    trainerName, evaluators, designation, sectionIncharge, experience, buddy, buddyContact,
    evalDate30, evalDate60, evalDate90, evalDate180,
    leavesAvailed, lateMarks,
    skippedPeriods,
  } = input

  const skipped: number[] = Array.isArray(skippedPeriods) ? skippedPeriods : []

  const evaluatorsWithTokens = evaluators.map(ev => ({
    name:    ev.name.trim(),
    email:   ev.email.toLowerCase().trim(),
    ...generateEvaluatorTokens(),
    approvers: (ev.approvers ?? [])
      .filter(ap => ap.name && ap.email)
      .map((ap, idx) => ({
        name:          ap.name.trim(),
        email:         ap.email.toLowerCase().trim(),
        approverToken: generateApproverToken(),
        order:         idx + 1,
      })),
  }))

  const evaluatorName = evaluatorsWithTokens.length > 0
    ? evaluatorsWithTokens.map(ev => ev.name).join(', ')
    : 'Your Evaluator'

  const approverName = sectionIncharge?.trim() || 'Your Section Incharge'

  const employee = await Employee.create({
    employeeCode, name, employeeEmail,
    department,
    joiningDate: new Date(joiningDate),
    trainerName, designation, sectionIncharge, experience, buddy, buddyContact,
    evaluators: evaluatorsWithTokens,
    leavesAvailed: leavesAvailed ?? defaultMonthly,
    lateMarks:     lateMarks     ?? defaultMonthly,
    evalDate30:  evalDate30  ? new Date(evalDate30)  : addDays(new Date(joiningDate), 30),
    evalDate60:  evalDate60  ? new Date(evalDate60)  : addDays(new Date(joiningDate), 60),
    evalDate90:  evalDate90  ? new Date(evalDate90)  : addDays(new Date(joiningDate), 90),
    evalDate180: evalDate180 ? new Date(evalDate180) : addDays(new Date(joiningDate), 180),
    skippedPeriods: skipped,
  })

  const evalDocs = []
  for (const ev of evaluatorsWithTokens) {
    for (const period of [30, 60, 90, 180] as const) {
      if (skipped.includes(period)) continue
      evalDocs.push({
        employeeId:     employee._id,
        evaluatorName:  ev.name,
        evaluatorEmail: ev.email,
        period,
        status: 'pending',
      })
    }
  }
  await Evaluation.insertMany(evalDocs)

  if (employeeEmail) {
    sendWelcomeEmail({
      employeeName: name,
      employeeEmail,
      employeeCode,
      department,
      designation: designation ?? '',
      joiningDate,
      evaluatorName,
      evaluatorEmails: evaluatorsWithTokens.map(ev => ev.email),
      approverName,
    }).catch(err => console.error('[Welcome Email] Failed to send:', err))
  }

  return employee
}
