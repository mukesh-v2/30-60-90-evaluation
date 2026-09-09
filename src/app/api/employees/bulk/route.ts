import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import { createEmployeeRecord, CreateEmployeeInput } from '@/lib/services/createEmployee'
import * as XLSX from 'xlsx'

interface RowResult {
  row:          number
  employeeCode: string
  success:      boolean
  error?:       string
}

function truthy(val: unknown): boolean {
  const s = String(val ?? '').trim().toLowerCase()
  return s === 'y' || s === 'yes' || s === 'true' || s === '1'
}

function parseRow(raw: Record<string, any>): { input?: CreateEmployeeInput; error?: string } {
  const employeeCode = String(raw.employeeCode ?? '').trim().toUpperCase()
  const name          = String(raw.name ?? '').trim()
  const employeeEmail = String(raw.employeeEmail ?? '').trim().toLowerCase()
  const department    = String(raw.department ?? '').trim()
  const joiningDateRaw = raw.joiningDate

  if (!employeeCode) return { error: 'employeeCode is required' }
  if (!name)          return { error: 'name is required' }
  if (!department)    return { error: 'department is required' }
  if (!joiningDateRaw) return { error: 'joiningDate is required' }
  if (employeeEmail && !/^\S+@\S+\.\S+$/.test(employeeEmail)) {
    return { error: `invalid employeeEmail: ${employeeEmail}` }
  }

  const joiningDate = new Date(joiningDateRaw)
  if (isNaN(joiningDate.getTime())) return { error: `invalid joiningDate: ${joiningDateRaw}` }

  const evaluatorName  = String(raw.Evaluator_Name ?? '').trim()
  const evaluatorEmail = String(raw.Evaluator_Email ?? '').trim().toLowerCase()
  if (!evaluatorName || !evaluatorEmail) {
    return { error: 'Evaluator_Name and Evaluator_Email are required' }
  }

  const approvers = [1, 2]
    .map(i => ({
      name:  String(raw[`Approver${i}_Name`] ?? '').trim(),
      email: String(raw[`Approver${i}_Email`] ?? '').trim().toLowerCase(),
    }))
    .filter(ap => ap.name && ap.email)

  const skippedPeriods = [30, 60, 90, 180].filter(p => truthy(raw[`Skip${p}`]))

  return {
    input: {
      employeeCode, name, employeeEmail, department,
      joiningDate,
      trainerName:     String(raw.trainerName ?? '').trim(),
      designation:     String(raw.designation ?? '').trim(),
      sectionIncharge: String(raw.sectionIncharge ?? '').trim(),
      experience:      String(raw.experience ?? '').trim(),
      buddy:           String(raw.buddy ?? '').trim(),
      buddyContact:    String(raw.buddyContact ?? '').trim(),
      evaluators: [{ name: evaluatorName, email: evaluatorEmail, approvers }],
      skippedPeriods,
    },
  }
}

const TEMPLATE_COLUMNS = [
  'employeeCode', 'name', 'employeeEmail', 'designation', 'department',
  'sectionIncharge', 'joiningDate', 'trainerName', 'buddy', 'buddyContact', 'experience',
  'Evaluator_Name', 'Evaluator_Email',
  'Approver1_Name', 'Approver1_Email', 'Approver2_Name', 'Approver2_Email',
  'Skip30', 'Skip60', 'Skip90', 'Skip180',
]

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const worksheet = XLSX.utils.aoa_to_sheet([TEMPLATE_COLUMNS])
  const workbook  = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Employees')
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="employee-bulk-upload-template.xlsx"',
    },
  })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await connectToDatabase()

  const formData = await req.formData()
  const file = formData.get('file') as File | null
  if (!file) return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })

  const buffer   = Buffer.from(await file.arrayBuffer())
  const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true })
  const sheet    = workbook.Sheets[workbook.SheetNames[0]]
  const rows     = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: '' })

  const results: RowResult[] = []

  for (let i = 0; i < rows.length; i++) {
    const rowNumber = i + 2 // header is row 1
    const raw = rows[i]
    const employeeCodeForReport = String(raw.employeeCode ?? '').trim().toUpperCase()

    const { input, error } = parseRow(raw)
    if (error || !input) {
      results.push({ row: rowNumber, employeeCode: employeeCodeForReport, success: false, error })
      continue
    }

    const existing = await Employee.findOne({ employeeCode: input.employeeCode }).lean()
    if (existing) {
      results.push({ row: rowNumber, employeeCode: input.employeeCode, success: false, error: 'employeeCode already exists' })
      continue
    }

    try {
      await createEmployeeRecord(input)
      results.push({ row: rowNumber, employeeCode: input.employeeCode, success: true })
    } catch (err: any) {
      results.push({ row: rowNumber, employeeCode: input.employeeCode, success: false, error: err.message || 'Unknown error' })
    }
  }

  const created = results.filter(r => r.success).length
  const failed  = results.length - created

  return NextResponse.json({ created, failed, results })
}
