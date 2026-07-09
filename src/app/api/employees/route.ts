import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import { generateEvaluatorTokens, generateApproverToken } from '@/lib/utils/tokenUtils'
import { addDays } from 'date-fns'
import { sendWelcomeEmail } from '@/lib/email/sendWelcomeEmail'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await connectToDatabase()
  const employees = await Employee.find({}).sort({ createdAt: -1 }).lean()
  return NextResponse.json({ employees })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    await connectToDatabase()
    const body = await req.json()
    const {
      employeeCode, name, employeeEmail, department, joiningDate,  // ← add employeeEmail
      trainerName, evaluators, designation, sectionIncharge, experience, buddy, buddyContact,
      evalDate30, evalDate60, evalDate90,
      leavesAvailed, lateMarks, 
    } = body


const defaultMonthly = { month1: 0, month2: 0, month3: 0, total: 0, remark: '' }


    const evaluatorsWithTokens = (evaluators as any[]).map(ev => ({
  name:    ev.name.trim(),
  email:   ev.email.toLowerCase().trim(),
  ...generateEvaluatorTokens(),
  approvers: ((ev.approvers ?? []) as { name: string; email: string }[])
    .filter(ap => ap.name && ap.email)
    .map((ap, idx) => ({
  name:          ap.name.trim(),
  email:         ap.email.toLowerCase().trim(),
  approverToken: generateApproverToken(),
  order:         idx + 1,
})),
}))

const evaluatorName = evaluatorsWithTokens.length > 0
  ? evaluatorsWithTokens.map(ev => ev.name).join(', ')  // e.g. "Alice, Bob"
  : 'Your Evaluator'

const approverName = sectionIncharge?.trim() || 'Your Section Incharge'


    const employee = await Employee.create({
  employeeCode, name,   employeeEmail,   
  department,
  joiningDate: new Date(joiningDate),
  trainerName, designation, sectionIncharge, experience, buddy, buddyContact,
  evaluators: evaluatorsWithTokens,
  leavesAvailed: leavesAvailed ?? defaultMonthly,
  lateMarks:     lateMarks     ?? defaultMonthly,
    evalDate30: evalDate30 ? new Date(evalDate30) : addDays(new Date(joiningDate), 30),
  evalDate60: evalDate60 ? new Date(evalDate60) : addDays(new Date(joiningDate), 60),
  evalDate90: evalDate90 ? new Date(evalDate90) : addDays(new Date(joiningDate), 90),
})

    // Pre-create evaluation documents for each evaluator × period
    const evalDocs = []
    for (const ev of evaluatorsWithTokens) {
      for (const period of [30, 60, 90] as const) {
        const tokenKey = `token${period}` as 'token30' | 'token60' | 'token90'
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

    return NextResponse.json({ employee }, { status: 201 })
  } catch (error: any) {
    if (error.code === 11000) {
      return NextResponse.json({ error: 'Employee code already exists' }, { status: 409 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}