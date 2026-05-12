import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import { notFound } from 'next/navigation'
import ApproverForm from '@/components/approver/ApproverForm'
import EvaluationSummary from '@/components/evaluations/EvaluationSummary'
import { formatDate } from '@/lib/utils/dateUtils'
import Image from 'next/image'

export default async function ApproverPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  await connectToDatabase()

  const employee = await Employee.findOne({
    'evaluators.approvers.approverToken': token,
  }).lean()

  if (!employee) notFound()

  const emp = JSON.parse(JSON.stringify(employee))

  let approver: any = null
  for (const ev of emp.evaluators) {
    const found = ev.approvers?.find((a: any) => a.approverToken === token)
    if (found) { approver = found; break }
  }

  // Sort approvers by order
const sortedApprovers = [...(evaluator?.approvers ?? [])]
  .map((a: any, i: number) => ({ ...a, order: a.order ?? i + 1 }))
  .sort((a: any, b: any) => a.order - b.order)

const thisApproverOrder: number =
  sortedApprovers.find((a: any) => a.approverToken === token)?.order ?? 1

// Check if a predecessor has NOT yet approved any of the evals
const predecessors = sortedApprovers.filter((a: any) => a.order < thisApproverOrder)
const isSequentiallyBlocked = evals.some((e: any) =>
  predecessors.some(
    (pred: any) => !e.approvals?.some((a: any) => a.approverEmail === pred.email)
  )
)

  const evaluations = await Evaluation.find({
    employeeId: emp._id,
    status:     { $in: ['submitted', 'approved'] },
  }).sort({ period: 1 }).lean()

  const evals = JSON.parse(JSON.stringify(evaluations))

  const allApproved = evals.length > 0 && evals.every(
  (e: any) =>
    e.approvals?.some((a: any) => a.approverEmail === approver?.email) ||
    e.approverEmail === approver?.email // legacy fallback
)

  // ── Already approved state ───────────────────────────────────
  if (allApproved) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #eef3fc 0%, #e8f5e6 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'Arial, sans-serif',
        padding: '24px 16px',
      }}>
        <div style={{ width: '100%', maxWidth: 520, textAlign: 'center' }}>

          {/* Brand */}
          <p style={{ margin: '0 0 4px', fontSize: 28, fontWeight: 'bold', letterSpacing: 2 }}>
            <span style={{ color: '#60ae56' }}>e</span>
            <span style={{ color: '#2b57a5' }}>STEP</span>
          </p>
          <p style={{ margin: '0 0 28px', fontSize: 12, color: '#4a6fa5', letterSpacing: 0.4 }}>
            Employee's Structured Tracking and Evaluation Platform
          </p>

          <div style={{
            background: '#ffffff',
            borderRadius: 12,
            overflow: 'hidden',
            boxShadow: '0 2px 16px rgba(0,0,0,0.10)',
          }}>
            {/* Green top bar */}
            <div style={{
              background: 'linear-gradient(135deg, #14532d 0%, #16a34a 100%)',
              padding: '20px 32px',
            }}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#ffffff',
                letterSpacing: 1, textTransform: 'camelcase' }}>
                Evaluation Approval
              </p>
            </div>

            {/* Brand — already approved state */}
<div style={{ textAlign: 'center', marginBottom: 24 }}>
  <Image
    src="/envirocare-logo.png"
    alt="Envirocare Labs"
    width={220}
    height={60}
    priority
    style={{ objectFit: 'contain', margin: '0 auto 8px' }}
  />
  <p style={{ margin: '0 0 4px', fontSize: 28, fontWeight: 'bold', letterSpacing: 2 }}>
    <span style={{ color: '#60ae56' }}>e</span>
    <span style={{ color: '#2b57a5' }}>STEP</span>
  </p>
  <p style={{ margin: '0 0 28px', fontSize: 12, color: '#4a6fa5', letterSpacing: 0.4 }}>
    Employee's Structured Tracking and Evaluation Platform
  </p>
</div>

            {/* Footer */}
            <div style={{
              background: '#f8fafc',
              borderTop: '1px solid #e2e8f0',
              padding: '16px 32px',
              textAlign: 'center',
            }}>
              <p style={{ margin: 0, fontSize: 12, color: '#94a3b8' }}>
                © {new Date().getFullYear()} Envirocare Labs. All rights reserved. — eSTEP
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── Sequentially blocked state ───────────────────────────────
if (isSequentiallyBlocked) {
  const pendingPredecessor = predecessors.find((pred: any) =>
    evals.some((e: any) => !e.approvals?.some((a: any) => a.approverEmail === pred.email))
  )
  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #eef3fc 0%, #e8f5e6 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'Arial, sans-serif', padding: '24px 16px',
    }}>
      <div style={{ width: '100%', maxWidth: 520, textAlign: 'center' }}>
        <p style={{ margin: '0 0 4px', fontSize: 28, fontWeight: 'bold', letterSpacing: 2 }}>
          <span style={{ color: '#60ae56' }}>e</span>
          <span style={{ color: '#2b57a5' }}>STEP</span>
        </p>
        <p style={{ margin: '0 0 28px', fontSize: 12, color: '#4a6fa5' }}>
          Employee's Structured Tracking and Evaluation Platform
        </p>
        <div style={{ background: '#fff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 16px rgba(0,0,0,0.10)' }}>
          <div style={{ background: 'linear-gradient(135deg, #92400e 0%, #d97706 100%)', padding: '20px 32px' }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#fff', letterSpacing: 1 }}>
              Approval Pending — Action Required by Previous Approver
            </p>
          </div>
          <div style={{ padding: '32px' }}>
            <p style={{ fontSize: 16, color: '#1e293b', marginBottom: 12 }}>
              Hi <strong>{approver?.name}</strong>,
            </p>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.7, marginBottom: 20 }}>
              You are <strong>Approver {thisApproverOrder}</strong> in the sequential approval chain for{' '}
              <strong>{emp.name}</strong>'s evaluation. Your turn begins after{' '}
              <strong>{pendingPredecessor?.name ?? 'the previous approver'}</strong> completes their review.
            </p>
            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '12px 16px', fontSize: 13, color: '#92400e' }}>
              ⏳ Please check back after the preceding approver has submitted their comments.
            </div>
          </div>
          <div style={{ background: '#f8fafc', borderTop: '1px solid #e2e8f0', padding: '16px 32px', textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: 12, color: '#94a3b8' }}>
              © {new Date().getFullYear()} Envirocare Labs. All rights reserved. — eSTEP
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

  // ── Main approver page ───────────────────────────────────────
  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #eef3fc 0%, #e8f5e6 100%)',
      fontFamily: 'Arial, sans-serif',
      padding: '32px 16px',
    }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>

        {/* Brand header */}
<div style={{ textAlign: 'center', marginBottom: 24}}>
  <Image
    src="/envirocare-logo.png"
    alt="Envirocare Labs"
    width={250}
    height={250}
    priority
    style={{ objectFit: 'contain', margin: '0 auto 8px' }}
  />
  <p style={{ margin: '0 0 2px', fontSize: 28, fontWeight: 'bold', letterSpacing: 2 }}>
    <span style={{ color: '#60ae56' }}>e</span>
    <span style={{ color: '#2b57a5' }}>STEP</span>
  </p>
  <p style={{ margin: 0, fontSize: 12, color: '#4a6fa5', letterSpacing: 0.4 }}>
    Employee's Structured Tracking and Evaluation Platform
  </p>
</div>

        {/* Main card */}
        <div style={{
          background: '#ffffff',
          borderRadius: 12,
          overflow: 'hidden',
          boxShadow: '0 2px 16px rgba(0,0,0,0.10)',
        }}>

          {/* Banner */}
          <div style={{
            background: 'linear-gradient(135deg, #1e40af 0%, #2b57a5 100%)',
            padding: '18px 40px',
            textAlign: 'center',
          }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#ffffff',
              letterSpacing: 1, textTransform: 'camelcase' }}>
              Evaluation Approval — Review &amp; Submit Your Comments
            </p>
          </div>

          <div style={{ padding: '36px 40px' }}>

            {/* Approver greeting */}
            <p style={{ fontSize: 16, color: '#1e293b', margin: '0 0 6px' }}>
              Hi <strong>{approver?.name}</strong>,
            </p>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.7, margin: '0 0 28px' }}>
              You are reviewing the eSTEP evaluation(s) for{' '}
              <strong>{emp.name}</strong>. Please go through the submitted
              assessments below and add your comments before approving.
            </p>

            {/* Employee info card */}
            <div style={{
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderLeft: '4px solid #2b57a5',
              borderRadius: '0 8px 8px 0',
              padding: '16px 24px',
              marginBottom: 28,
            }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: '#1e40af',
                margin: '0 0 14px', letterSpacing: 0.5 }}>
                Employee Details
              </p>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                gap: '10px 24px',
              }}>
                {[
                  ['Employee Name',  emp.name],
                  ['Employee Code',  emp.employeeCode],
                  ['Department',     emp.department],
                  ['Designation',    emp.designation  || '—'],
                  ['Joining Date',   formatDate(emp.joiningDate)],
                  ['Trainer',        emp.trainerName  || '—'],
                  ['Experience',     emp.experience   || '—'],
                ].map(([label, val]) => (
                  <div key={label}>
                    <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700,
                      textTransform: 'camelcase', letterSpacing: 0.5, marginBottom: 2 }}>
                      {label}
                    </div>
                    <div style={{ fontSize: 13, color: '#1e293b', fontWeight: 600 }}>
                      {val}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Journey progress tracker */}
            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              padding: '16px 24px',
              marginBottom: 32,
            }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: '#64748b', margin: '0 0 12px',
                textTransform: 'camelcase', letterSpacing: 0.5 }}>
                Evaluation Journey
              </p>
              <div style={{ display: 'flex', gap: 0 }}>
                {[
                  { period: 30, color: '#2b57a5' },
                  { period: 60, color: '#7c3aed' },
                  { period: 90, color: '#059669' },
                ].map(({ period, color }, idx) => {
                  const submitted = evals.find((e: any) => e.period === period)
                  const isApproved = submitted?.status === 'approved'
                  const isPending  = submitted?.status === 'submitted'
                  const isMissing  = !submitted

                  const bg = isApproved ? '#60ae56'
                           : isPending  ? color
                           : '#e2e8f0'

                  const textColor = isMissing ? '#94a3b8' : '#ffffff'

                  const statusLabel = isApproved ? `Day ${period} ✓`
                                    : isPending  ? `Day ${period} — Pending`
                                    : `Day ${period}`

                  const statusColor = isApproved ? '#60ae56'
                                    : isPending  ? color
                                    : '#94a3b8'

                  return (
                    <div key={period} style={{
                      flex: 1,
                      textAlign: 'center',
                      paddingRight: idx < 2 ? 8 : 0,
                    }}>
                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        background: bg,
                        fontSize: 12,
                        fontWeight: 700,
                        color: textColor,
                      }}>
                        {period}
                      </div>
                      <p style={{ margin: '6px 0 0', fontSize: 11, fontWeight: 600, color: statusColor }}>
                        {statusLabel}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Divider + section heading */}
            <p style={{ fontSize: 13, fontWeight: 700, color: '#374151', margin: '0 0 16px',
              textTransform: 'camelcase', letterSpacing: 0.5,
              borderBottom: '2px solid #e2e8f0', paddingBottom: 8 }}>
              Submitted Evaluations
            </p>

            {/* Evaluation summary */}
            <EvaluationSummary
              evaluations={evals}
              evaluators={emp.evaluators ?? []}
            />

            {/* Approver form */}
            <div style={{
              marginTop: 32,
              paddingTop: 28,
              borderTop: '2px solid #e2e8f0',
            }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: '#374151', margin: '0 0 16px',
                textTransform: 'camelcase', letterSpacing: 0.5 }}>
                Your Comments &amp; Approval
              </p>
              <ApproverForm
                employeeId={emp._id}
                approverEmail={approver?.email ?? ''}
                approverToken={token}
                evaluationIds={evals
  .filter((e: any) =>
    !e.approvals?.some((a: any) => a.approverEmail === approver?.email) &&
    e.approverEmail !== approver?.email
  )
  .map((e: any) => e._id)}
              />
            </div>

          </div>

          {/* Footer */}
          <div style={{
            background: '#f8fafc',
            borderTop: '1px solid #e2e8f0',
            padding: '20px 40px',
            textAlign: 'center',
          }}>
            <p style={{ margin: 0, fontSize: 12, color: '#94a3b8' }}>
              © {new Date().getFullYear()} Envirocare Labs. All rights reserved. — eSTEP
            </p>
            <p style={{ margin: '4px 0 0', fontSize: 11, color: '#cbd5e1' }}>
              This page is intended only for the approver it was sent to.
            </p>
          </div>

        </div>
      </div>
    </div>
  )
}