import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import EmailLog from '@/models/EmailLog'
import { notFound } from 'next/navigation'
import EmployeeStatusCard from '@/components/employees/EmployeeStatusCard'
import EvaluationSummary from '@/components/evaluations/EvaluationSummary'
import EvaluationTimeline from '@/components/evaluations/EvaluationTimeline'
import ManualReminderPanel from '@/components/employees/ManualReminderPanel'  // ← NEW
import Link from 'next/link'
import { formatDate } from '@/lib/utils/dateUtils'
import ExitEmployeeButton from '@/components/employees/ExitEmployeeButton'
import DeleteEmployeeButton from '@/components/employees/DeleteEmployeeButton'
import AttendanceTable from '@/components/employees/AttendanceTable'
import HRDecisionPanel from '@/components/employees/HRDecisionPanel'
import PDFDownloadButton from '@/components/employees/PDFDownloadButton'
import { buildWhatsAppUrl } from '@/lib/whatsapp'
import { Reveal } from '@/components/motion/Reveal'

export default async function EmployeeDetailPage({
  params,searchParams,
}: {
  params:       Promise<{ employeeId: string }>
  searchParams: Promise<{ pdf?: string }>
}) {
  const { employeeId } = await params
  const { pdf }        = await searchParams
  const isPdf          = pdf === '1'

  await connectToDatabase()

  const employee = await Employee.findById(employeeId).lean()
  if (!employee) notFound()

  const evaluations = await Evaluation.find({ employeeId }).lean()
  const emailLogs   = await EmailLog.find({ employeeId }).lean()

  const emp   = JSON.parse(JSON.stringify(employee))
  const evals = JSON.parse(JSON.stringify(evaluations))
  const logs  = JSON.parse(JSON.stringify(emailLogs))

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <Reveal className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{emp.name}</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {emp.employeeCode} · {emp.department} · Joined {formatDate(emp.joiningDate)}
          </p>
        </div>
        {!isPdf && (
  <div className="flex flex-wrap gap-2 items-center">
    <ExitEmployeeButton
      employeeId={employeeId}
      employeeName={emp.name}
      exited={emp.exited ?? false}
      exitDate={emp.exitDate ?? null}
    />
    <PDFDownloadButton employeeId={employeeId} employeeName={emp.name} />
    {emp.buddyContact && emp.buddy && (
      <a
        href={buildWhatsAppUrl(emp.buddyContact, emp.buddy, emp.name, emp.joiningDate)}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-secondary flex items-center gap-1.5"
      >
        <img src="https://img.icons8.com/color/48/whatsapp--v1.png" alt="WhatsApp" className="w-5 h-5" />
        Buddy
      </a>
    )}
    <Link href="/employees" className="btn-secondary">← Back</Link>
    <Link href={`/employees/${employeeId}/edit`} className="btn-secondary">Edit</Link>
    <DeleteEmployeeButton employeeId={employeeId} employeeName={emp.name} />
  </div>
)}
      </Reveal>

      {/* Status Card */}
      <Reveal delay={0.08}>
        <EmployeeStatusCard employee={emp} />
      </Reveal>

      <div className="mt-6">
  <AttendanceTable
    employeeId={employeeId}
    joiningDate={emp.joiningDate}
    leavesAvailed={emp.leavesAvailed}
    lateMarks={emp.lateMarks}
    readonly={isPdf}
    />
</div>
      {/* Timeline */}
      <div className="mt-6">
       <EvaluationTimeline
       employee={emp}
       evaluators={emp.evaluators}    // ← ADD THIS
       evaluations={evals}
       />
      </div>

      {/* ── Manual Reminder Panel ── */}
      <div className="mt-6">
  <ManualReminderPanel
    employeeId={employeeId}
    evaluators={emp.evaluators ?? []}
    evaluations={evals}
    joiningDate={emp.joiningDate}
    evalDate30={emp.evalDate30}
    evalDate60={emp.evalDate60}
    evalDate90={emp.evalDate90}
    evalDate180={emp.evalDate180}
    skippedPeriods={emp.skippedPeriods}
    readOnly={isPdf}
  />
</div>

      {/* Submitted Evaluations */}
      <div className="mt-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Submitted Evaluations</h2>
        <EvaluationSummary
  evaluations={evals}
  evaluators={emp.evaluators}   // ← ADD THIS
  employeeId={employeeId}
/>
      </div>

      <div className="mt-6">
        <HRDecisionPanel
        employeeId={employeeId}
        evaluators={emp.evaluators}
        evaluations={evals}
        hrDecision={emp.hrDecision}
        hrRemarks={emp.hrRemarks}
        readOnly={isPdf}
        />
        </div>

      <div className="mt-6">
        <HRDecisionPanel
        employeeId={employeeId}
        evaluators={emp.evaluators}
        evaluations={evals}
        hrDecision={emp.hrDecision180}
        hrRemarks={emp.hrRemarks180}
        readOnly={isPdf}
        period={180}
        confirmationDate={emp.confirmationDate}
        extensionPeriod={emp.extensionPeriod}
        revisedReviewDate={emp.revisedReviewDate}
        focusAreas={emp.focusAreas}
        specificExpectations={emp.specificExpectations}
        personalNote180={emp.personalNote180}
        exitDate={emp.exitDate}
        />
        </div>

      {/* Email Log */}
      {!isPdf && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Email Logs</h2>
          {logs.length === 0 ? (
            <p className="text-sm text-gray-400">No emails sent yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-4 py-3 font-semibold text-gray-600">Evaluator</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600">Period</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600">Day Trigger</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600">Sent At</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log: any) => (
                    <tr key={log._id} className="border-b border-gray-50">
                      <td className="px-4 py-3">{log.evaluatorEmail}</td>
                      <td className="px-4 py-3">{log.period}-day</td>
                      <td className="px-4 py-3">
                        {log.dayTrigger === 0 ? 'Manual' : `Day ${log.dayTrigger}`}
                      </td>
                      <td className="px-4 py-3">{formatDate(log.sentAt)}</td>
                      <td className="px-4 py-3">{log.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}