import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'

function fmtDate(d: any): string {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function fmtDateTime(d: any): string {
  if (!d) return ''
  return new Date(d).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  })
}

// Resolve approver info from an evaluation — supports both new approvals[] and legacy flat fields
function getApproverInfo(ev: any, employeeEvaluators: any[], evaluatorEmail: string) {
  // New approvals array — preferred
  if (ev?.approvals && ev.approvals.length > 0) {
    return {
      names:    ev.approvals.map((a: any) => a.approverName || a.approverEmail).join(' | '),
      emails:   ev.approvals.map((a: any) => a.approverEmail).join(' | '),
      dates:    ev.approvals.map((a: any) => fmtDateTime(a.approvedAt)).join(' | '),
      comments: ev.approvals.map((a: any) => a.approverComments || '—').join(' | '),
    }
  }
  // Legacy flat fields — resolve name from Employee model
  if (ev?.approverEmail) {
    const evaluator = employeeEvaluators?.find((e: any) => e.email === evaluatorEmail)
    const approverDoc = evaluator?.approvers?.find(
      (a: any) => a.email?.toLowerCase() === ev.approverEmail?.toLowerCase()
    )
    return {
      names:    approverDoc?.name || ev.approverEmail,
      emails:   ev.approverEmail,
      dates:    fmtDateTime(ev.approvedAt),
      comments: ev.approverComments || '—',
    }
  }
  return { names: '', emails: '', dates: '', comments: '' }
}

// Returns ALL configured approvers for an evaluator (regardless of approval status)
function getAssignedApprovers(employeeEvaluators: any[], evaluatorEmail: string) {
  const evaluator = employeeEvaluators?.find((e: any) => e.email === evaluatorEmail)
  if (!evaluator?.approvers?.length) return { names: '', emails: '' }
  return {
    names:  evaluator.approvers.map((a: any) => a.name  || a.email).join(' | '),
    emails: evaluator.approvers.map((a: any) => a.email).join(' | '),
  }
}

const PERIOD_30_PARAMS = [
  'Role Understanding & Expectation Clarity',
  'Process & SOP Alignment',
  'Work Discipline & Compliance',
]
const PERIOD_60_PARAMS = [
  'Independent Task Execution',
  'Quality & Timeliness of Output',
  'Cross-functional Coordination',
]
const PERIOD_90_PARAMS = [
  'Delivery at Role Level',
  'Ownership & Accountability',
  'Quality & Process Discipline',
  'Problem Handling & Initiative',
]

function getRating(ev: any, param: string): string {
  const score = ev?.scores?.find((s: any) => s.parameter === param)
  return score?.rating ?? ''
}

function getRemark(ev: any, param: string): string {
  const score = ev?.scores?.find((s: any) => s.parameter === param)
  return score?.remark ?? ''
}

function escapeCsv(val: any): string {
  const str = String(val ?? '')
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await connectToDatabase()

  const employees = await Employee.find({}).lean()

  const headers = [
    // Employee Master
    'Employee Code', 'Employee Name', 'Designation', 'Department',
    'Date of Joining', 'Experience', 'Section Incharge', 'Trainer', 'Buddy', 'Employee Email',
    // Attendance
    'Leaves – Month 1', 'Leaves – Month 2', 'Leaves – Month 3', 'Total Leaves Availed',
    'Late Marks – Month 1', 'Late Marks – Month 2', 'Late Marks – Month 3', 'Total Late Marks',
    // 30-Day
    '30-Day Eval Date', '30-Day Evaluator',
    'Role Understanding & Expectation Clarity – Rating', 'Role Understanding & Expectation Clarity – Remark',
    'Process & SOP Alignment – Rating', 'Process & SOP Alignment – Remark',
    'Work Discipline & Compliance – Rating', 'Work Discipline & Compliance – Remark',
    '30-Day Submitted On', '30-Day Status',
    '30-Day Assigned Approvers', '30-Day Assigned Approvers Email',
'30-Day Approved By', '30-Day Approved By Email', '30-Day Approved On', '30-Day Approver Comments',
    // 60-Day
    '60-Day Eval Date', '60-Day Evaluator',
    'Independent Task Execution – Rating', 'Independent Task Execution – Remark',
    'Quality & Timeliness of Output – Rating', 'Quality & Timeliness of Output – Remark',
    'Cross-functional Coordination – Rating', 'Cross-functional Coordination – Remark',
    '60-Day Submitted On', '60-Day Status',
    '60-Day Assigned Approvers', '60-Day Assigned Approvers Email',
'60-Day Approved By', '60-Day Approved By Email', '60-Day Approved On', '60-Day Approver Comments',
    // 90-Day
    '90-Day Eval Date', '90-Day Evaluator',
    'Delivery at Role Level – Rating', 'Delivery at Role Level – Remark',
    'Ownership & Accountability – Rating', 'Ownership & Accountability – Remark',
    'Quality & Process Discipline – Rating', 'Quality & Process Discipline – Remark',
    'Problem Handling & Initiative – Rating', 'Problem Handling & Initiative – Remark',
    '90-Day Submitted On', '90-Day Status',
    '90-Day Assigned Approvers', '90-Day Assigned Approvers Email',
'90-Day Approved By', '90-Day Approved By Email', '90-Day Approved On', '90-Day Approver Comments',
    // HR Decision
    'HR Decision', 'HR Remarks', 'Employee Feedback (90-Day)',
    'Probation Status', 'Exit Date', 'Record Created On',
  ]

  const rows: string[][] = [headers]

  for (const emp of employees) {
    const evals = await Evaluation.find({ employeeId: emp._id }).lean()

    const evalByPeriod = (period: number) => evals.find((e: any) => e.period === period)

    const ev30 = evalByPeriod(30)
    const ev60 = evalByPeriod(60)
    const ev90 = evalByPeriod(90)

    // Evaluator name lookup
    const evalName = (ev: any) => {
      if (!ev) return ''
      const match = (emp as any).evaluators?.find((e: any) => e.email === ev.evaluatorEmail)
      return match?.name ?? ev.evaluatorEmail ?? ''
    }

    const ap30 = getApproverInfo(ev30, (emp as any).evaluators, (ev30 as any)?.evaluatorEmail)
const ap60 = getApproverInfo(ev60, (emp as any).evaluators, (ev60 as any)?.evaluatorEmail)
const ap90 = getApproverInfo(ev90, (emp as any).evaluators, (ev90 as any)?.evaluatorEmail)

const assigned30 = getAssignedApprovers((emp as any).evaluators, (ev30 as any)?.evaluatorEmail ?? '')
const assigned60 = getAssignedApprovers((emp as any).evaluators, (ev60 as any)?.evaluatorEmail ?? '')
const assigned90 = getAssignedApprovers((emp as any).evaluators, (ev90 as any)?.evaluatorEmail ?? '')

    const hrDecisionLabel: Record<string, string> = {
      continue_probation:   'Continue Probation',
      discontinue_services: 'Discontinue Services',
      exceeds_expectations: 'Exceeds Expectations',
    }

    const e = emp as any

    const row = [
      e.employeeCode,
      e.name,
      e.designation     || '',
      e.department,
      fmtDate(e.joiningDate),
      e.experience      || '',
      e.sectionIncharge || '',
      e.trainerName,
      e.buddy           || '',
      e.employeeEmail   || '',
      // Leaves
      e.leavesAvailed?.month1 ?? 0,
      e.leavesAvailed?.month2 ?? 0,
      e.leavesAvailed?.month3 ?? 0,
      e.leavesAvailed?.total  ?? 0,
      // Late Marks
      e.lateMarks?.month1 ?? 0,
      e.lateMarks?.month2 ?? 0,
      e.lateMarks?.month3 ?? 0,
      e.lateMarks?.total  ?? 0,
      // 30-Day
      fmtDate(e.evalDate30),
      evalName(ev30),
      getRating(ev30, PERIOD_30_PARAMS[0]), getRemark(ev30, PERIOD_30_PARAMS[0]),
      getRating(ev30, PERIOD_30_PARAMS[1]), getRemark(ev30, PERIOD_30_PARAMS[1]),
      getRating(ev30, PERIOD_30_PARAMS[2]), getRemark(ev30, PERIOD_30_PARAMS[2]),
      fmtDateTime((ev30 as any)?.submittedAt),
      ev30?.status ?? 'pending',
      assigned30.names, assigned30.emails, ap30.names, ap30.emails, ap30.dates, ap30.comments,
      // 60-Day
      fmtDate(e.evalDate60),
      evalName(ev60),
      getRating(ev60, PERIOD_60_PARAMS[0]), getRemark(ev60, PERIOD_60_PARAMS[0]),
      getRating(ev60, PERIOD_60_PARAMS[1]), getRemark(ev60, PERIOD_60_PARAMS[1]),
      getRating(ev60, PERIOD_60_PARAMS[2]), getRemark(ev60, PERIOD_60_PARAMS[2]),
      fmtDateTime((ev60 as any)?.submittedAt),
      ev60?.status ?? 'pending',
      assigned60.names, assigned60.emails, ap60.names, ap60.emails, ap60.dates, ap60.comments,
      // 90-Day
      fmtDate(e.evalDate90),
      evalName(ev90),
      getRating(ev90, PERIOD_90_PARAMS[0]), getRemark(ev90, PERIOD_90_PARAMS[0]),
      getRating(ev90, PERIOD_90_PARAMS[1]), getRemark(ev90, PERIOD_90_PARAMS[1]),
      getRating(ev90, PERIOD_90_PARAMS[2]), getRemark(ev90, PERIOD_90_PARAMS[2]),
      getRating(ev90, PERIOD_90_PARAMS[3]), getRemark(ev90, PERIOD_90_PARAMS[3]),
      fmtDateTime((ev90 as any)?.submittedAt),
      ev90?.status ?? 'pending',
      assigned90.names, assigned90.emails, ap90.names, ap90.emails, ap90.dates, ap90.comments,
      // HR Decision
      hrDecisionLabel[e.hrDecision] ?? '',
      e.hrRemarks ?? '',
      (ev90 as any)?.employeeFeedback ?? '',
      e.exited ? 'Exited' : 'Active',
      fmtDate(e.exitDate),
      fmtDateTime(e.createdAt),
    ]

    rows.push(row.map(escapeCsv))
  }

  const csv = rows.map(r => r.join(',')).join('\n')
  const filename = `eSTEP_MIS_Report_${new Date().toISOString().slice(0, 10)}.csv`

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type':        'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}