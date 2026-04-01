import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import { notFound } from 'next/navigation'
import ApproverForm from '@/components/approver/ApproverForm'
import EvaluationSummary from '@/components/evaluations/EvaluationSummary'
import { formatDate } from '@/lib/utils/dateUtils'

export default async function ApproverPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  await connectToDatabase()

  // Find employee who has this approver token
  const employee = await Employee.findOne({
  'evaluators.approvers.approverToken': token   // ← updated path
}).lean()

if (!employee) notFound()

const emp = JSON.parse(JSON.stringify(employee))

// Find the approver from within evaluators
let approver: any = null
for (const ev of emp.evaluators) {
  const found = ev.approvers?.find((a: any) => a.approverToken === token)
  if (found) { approver = found; break }
}

  // Fetch all submitted evaluations for this employee
  const evaluations = await Evaluation.find({
    employeeId: emp._id,
    status:     { $in: ['submitted', 'approved'] },
  }).sort({ period: 1 }).lean()

  const evals = JSON.parse(JSON.stringify(evaluations))

  // Check if this approver has already approved all submitted evals
  const allApproved = evals.length > 0 && evals.every(
    (e: any) => e.status === 'approved' && e.approverEmail === approver?.email
  )

  if (allApproved) {
    return (
      <div style={{ fontFamily: 'Arial, sans-serif', maxWidth: 700, margin: '60px auto', padding: 24 }}>
        <div style={{ textAlign: 'center', padding: '40px 24px', background: '#f0fdf4',
          borderRadius: 12, border: '1px solid #bbf7d0' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
          <h2 style={{ color: '#166534', margin: '0 0 8px' }}>Already Approved</h2>
          <p style={{ color: '#4b5563', margin: 0 }}>
            You have already approved all evaluations for <strong>{emp.name}</strong>.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', maxWidth: 860, margin: '0 auto', padding: 24 }}>

      {/* Header */}
      <div style={{ marginBottom: 28, paddingBottom: 16, borderBottom: '2px solid #1e3a5f' }}>
        <h1 style={{ margin: '0 0 4px', fontSize: 22, color: '#1e3a5f' }}>
          Evaluation Approval
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
          Hi <strong>{approver?.name}</strong> — reviewing evaluations for{' '}
          <strong>{emp.name}</strong> ({emp.employeeCode} · {emp.department})
        </p>
      </div>

      {/* Employee Info */}
      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8,
        padding: '14px 18px', marginBottom: 24 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 12 }}>
          {[
            ['Joining Date',  formatDate(emp.joiningDate)],
            ['Designation',   emp.designation  || '—'],
            ['Trainer',       emp.trainerName  || '—'],
            ['Experience',    emp.experience   || '—'],
          ].map(([label, val]) => (
            <div key={label}>
              <div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase',
                fontWeight: 700, marginBottom: 2 }}>{label}</div>
              <div style={{ fontSize: 13, color: '#1e293b', fontWeight: 600 }}>{val}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Evaluation Summary — read only view */}
      <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1e293b', marginBottom: 12 }}>
        Submitted Evaluations
      </h2>
      <EvaluationSummary
        evaluations={evals}
        evaluators={emp.evaluators ?? []}
      />

      {/* Approver Comment + Approve button */}
      <div style={{ marginTop: 32 }}>
        <ApproverForm
          employeeId={emp._id}
          approverEmail={approver?.email ?? ''}
          approverToken={token}
          evaluationIds={evals.filter((e: any) => e.status === 'submitted').map((e: any) => e._id)}
        />
      </div>

    </div>
  )
}