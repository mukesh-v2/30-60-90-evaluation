import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import connectToDatabase from '@/lib/db/mongoose'
import Evaluation from '@/models/Evaluation'
import Employee from '@/models/Employee'
import { sendApproverEmail } from '@/lib/email/sendApproverEmail'
import { sendEvaluatorConfirmation } from '@/lib/email/sendEvaluatorConfirmation'

const WRITTEN_TEST_ALLOWED_TYPES = ['application/pdf']
const WRITTEN_TEST_MAX_BYTES = 10 * 1024 * 1024 // 10 MB

async function saveWrittenTestFile(employeeId: string, evaluationId: string, file: File): Promise<{ filePath: string; fileName: string }> {
  if (!WRITTEN_TEST_ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Written test file must be a PDF')
  }
  if (file.size > WRITTEN_TEST_MAX_BYTES) {
    throw new Error('Written test file must be under 10 MB')
  }

  const dir = path.join(process.cwd(), 'uploads', 'written-tests', employeeId)
  await mkdir(dir, { recursive: true })

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const fileName = `${evaluationId}-${safeName}`
  const fullPath = path.join(dir, fileName)

  const buffer = Buffer.from(await file.arrayBuffer())
  await writeFile(fullPath, buffer)

  // Stored as a logical, forward-slash path (not path.join) so it's safe to split
  // on '/' later regardless of the OS the server runs on (path.join uses '\' on Windows).
  return { filePath: `uploads/written-tests/${employeeId}/${fileName}`, fileName: file.name }
}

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
      { 'evaluators.token180': token },
    ],
  }).lean()

  if (!employee) {
    return NextResponse.json({ error: 'Invalid or expired link' }, { status: 404 })
  }

  const emp = employee as any

  const evaluator = emp.evaluators?.find(
    (ev: any) => ev.token30 === token || ev.token60 === token || ev.token90 === token || ev.token180 === token
  )

  const period: 30 | 60 | 90 | 180 =
    evaluator?.token30 === token ? 30 :
    evaluator?.token60 === token ? 60 :
    evaluator?.token90 === token ? 90 : 180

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
  try {
  const { token } = await params
  await connectToDatabase()

  const employee = await Employee.findOne({
    $or: [
      { 'evaluators.token30': token },
      { 'evaluators.token60': token },
      { 'evaluators.token90': token },
      { 'evaluators.token180': token },
    ],
  })

  if (!employee) return NextResponse.json({ error: 'Invalid token' }, { status: 404 })

  const evaluator = employee.evaluators.find(
    (ev: any) => ev.token30 === token || ev.token60 === token || ev.token90 === token || ev.token180 === token
  )

  const period: 30 | 60 | 90 | 180 =
    evaluator?.token30 === token ? 30 :
    evaluator?.token60 === token ? 60 :
    evaluator?.token90 === token ? 90 : 180

  const existing = await Evaluation.findOne({
    employeeId:     employee._id,
    evaluatorEmail: evaluator?.email ?? '',
    period,
    status:         'submitted',
  })
  if (existing) return NextResponse.json({ error: 'Already submitted' }, { status: 409 })

  let scores: any
  let guardrail180: any
  let developmentNotes180: any
  let writtenTestScore: number | undefined
  let writtenTestMaxScore: number | undefined
  let writtenTestFile: File | null = null

  if (period === 180) {
    // 180-day submissions include a file upload, so they come in as multipart form data
    const formData = await req.formData()
    scores               = JSON.parse(String(formData.get('scores') ?? '[]'))
    guardrail180         = JSON.parse(String(formData.get('guardrail180') ?? '{}'))
    developmentNotes180  = JSON.parse(String(formData.get('developmentNotes180') ?? '{}'))
    const scoreRaw       = formData.get('writtenTestScore')
    const maxScoreRaw    = formData.get('writtenTestMaxScore')
    writtenTestScore     = scoreRaw    ? Number(scoreRaw)    : undefined
    writtenTestMaxScore  = maxScoreRaw ? Number(maxScoreRaw) : undefined
    writtenTestFile      = formData.get('writtenTestFile') as File | null
  } else {
    const body = await req.json()
    scores = body.scores
  }

  const savedEvaluation = await Evaluation.findOneAndUpdate(
    { employeeId: employee._id, evaluatorEmail: evaluator?.email ?? '', period },
    {
      scores,
      ...(period === 180 ? { guardrail180, developmentNotes180 } : {}),
      reviewDate:  new Date(),
      status:      'submitted',
      submittedAt: new Date(),
    },
    { upsert: true, new: true }
  )

  if (period === 180 && writtenTestFile && writtenTestScore !== undefined) {
    try {
      const { filePath, fileName } = await saveWrittenTestFile(
        String(employee._id), String(savedEvaluation._id), writtenTestFile
      )
      savedEvaluation.writtenTest = {
        score: writtenTestScore,
        ...(writtenTestMaxScore !== undefined ? { maxScore: writtenTestMaxScore } : {}),
        filePath, fileName, uploadedAt: new Date(),
      }
      await savedEvaluation.save()
    } catch (err: any) {
      return NextResponse.json({ error: err.message || 'Failed to save written test file' }, { status: 400 })
    }
  }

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
  (ev: any) => ev.token30 === token || ev.token60 === token || ev.token90 === token || ev.token180 === token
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
  } catch (error: any) {
    console.error('[Evaluation Submit] Failed:', error)
    return NextResponse.json({ error: error.message || 'Submission failed' }, { status: 500 })
  }
}