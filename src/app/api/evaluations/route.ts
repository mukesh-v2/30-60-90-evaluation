import { NextRequest, NextResponse } from 'next/server'
import connectToDatabase from '@/lib/db/mongoose'
import Evaluation from '@/models/Evaluation'
import Employee from '@/models/Employee'

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params
  await connectToDatabase()

  // Find employee by token across all 3 periods
  const employee = await Employee.findOne({
    $or: [
      { 'evaluators.token30': token },
      { 'evaluators.token60': token },
      { 'evaluators.token90': token },
    ],
  }).lean()  // ← no .select() — fetch ALL fields

  if (!employee) {
    return NextResponse.json({ error: 'Invalid or expired link' }, { status: 404 })
  }

  // Identify evaluator + period
  const evaluator = (employee as any).evaluators?.find(
    (ev: any) => ev.token30 === token || ev.token60 === token || ev.token90 === token
  )
  const period: 30 | 60 | 90 =
    evaluator?.token30 === token ? 30 :
    evaluator?.token60 === token ? 60 : 90

  // Check already submitted
  const existing = await Evaluation.findOne({
    employeeId:     (employee as any)._id,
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
      name:            (employee as any).name,
      employeeCode:    (employee as any).employeeCode,
      designation:     (employee as any).designation     ?? '',
      department:      (employee as any).department,
      sectionIncharge: (employee as any).sectionIncharge ?? '',
      joiningDate:     (employee as any).joiningDate,
      trainerName:     (employee as any).trainerName,
      buddy:           (employee as any).buddy           ?? '',
      experience:      (employee as any).experience      ?? '',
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
  const { scores, decision } = body

  await Evaluation.findOneAndUpdate(
    { employeeId: employee._id, evaluatorEmail: evaluator?.email ?? '', period },
    {
      scores,
      reviewDate:  new Date(),   // ← always server-side today
      decision:    period === 90 ? decision : undefined,
      status:      'submitted',
      submittedAt: new Date(),
    },
    { upsert: true, new: true }
  )

  return NextResponse.json({ success: true })
}