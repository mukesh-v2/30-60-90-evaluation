'use client'
import { use, useEffect, useState } from 'react'
import { ScoreTable30_60, ScoreTable90, ScoreTable180, type ParameterScore } from '@/components/evaluations/ScoreTables'
import { formatDate } from '@/lib/utils/dateUtils'
import RatingScale from '@/components/evaluations/RatingScale'
import { EMPLOYEE_FEEDBACK_180_QUESTIONS, EMPLOYEE_FEEDBACK_180_SCALE, type EmployeeFeedbackKey180 } from '@/lib/utils/employeeFeedback180'

const HEADER_COLOR: Record<number, string> = {
  30:  '#2b57a5',
  60:  '#7c3aed',
  90:  '#166534',
  180: '#0f766e',
}

const PERIOD_TITLE: Record<number, string> = {
  30:  'One Month Evaluation',
  60:  'Second Month Evaluation',
  90:  'Third Month Evaluation',
  180: 'Six Month Evaluation',
}

interface ApprovalEntry {
  approverName:     string
  approverEmail:    string
  approverComments: string
  approvedAt:       string
}

interface PageInfo {
  period:           number
  employeeName:     string
  employeeCode:     string
  department?:      string
  designation?:     string
  joiningDate?:     string
  evaluatorName:    string
  evaluatorEmail:   string
  scores:           ParameterScore[]
  approverName:     string
  approverComments: string
  approvals?:       ApprovalEntry[]
  reviewDate?:      string
  submittedAt?:     string
  approvedAt?:      string
}

export default function EmployeeFeedbackPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)

  const [info, setInfo]         = useState<PageInfo | null>(null)
  const [feedback, setFeedback] = useState('')
  const [status, setStatus]     = useState<'idle' | 'loading' | 'done' | 'error' | 'used'>('idle')
  const [formError, setFormError] = useState('')

  // 180-day only — employee rating their evaluator
  const [ratings180, setRatings180] = useState<Record<EmployeeFeedbackKey180, string>>(
    Object.fromEntries(EMPLOYEE_FEEDBACK_180_QUESTIONS.map(q => [q.key, ''])) as Record<EmployeeFeedbackKey180, string>
  )
  const [supportSuggestion, setSupportSuggestion] = useState('')

  useEffect(() => {
    fetch(`/api/employee-feedback/${token}`)
      .then(r => r.json())
      .then(d => {
        if (d.alreadySubmitted) setStatus('used')
        else setInfo(d)
      })
  }, [token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')

    if (info?.period === 180) {
      const missing = EMPLOYEE_FEEDBACK_180_QUESTIONS.filter(q => !ratings180[q.key])
      if (missing.length > 0) {
        setFormError('Please rate all 5 questions before submitting.')
        return
      }
    }

    setStatus('loading')
    const res = await fetch(`/api/employee-feedback/${token}`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(
        info?.period === 180
          ? { ratings: ratings180, supportSuggestion }
          : { feedback }
      ),
    })
    setStatus(res.ok ? 'done' : 'error')
  }

  if (status === 'used') return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #eef3fc 0%, #e8f5e6 100%)', fontFamily: 'Arial, sans-serif', padding: '32px 16px' }}>
      <div style={{ maxWidth: 600, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <img src="http://estep.envirocarelabs.com/envirocare-logo.png" alt="Envirocare Labs" width={250} height={80}
            style={{ objectFit: 'contain', margin: '0 auto 8px', display: 'block' }} />
          <p style={{ margin: '0 0 2px', fontSize: 28, fontWeight: 'bold', letterSpacing: 2 }}>
            <span style={{ color: '#60ae56' }}>e</span><span style={{ color: '#2b57a5' }}>STEP</span>
          </p>
          <p style={{ margin: 0, fontSize: 12, color: '#4a6fa5', letterSpacing: 0.4 }}>
            Employee&apos;s Structured Tracking and Evaluation Platform
          </p>
        </div>
        <div style={{ background: '#ffffff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 16px rgba(0,0,0,0.10)' }}>
          <div style={{ background: 'linear-gradient(135deg, #14532d 0%, #16a34a 100%)', padding: '20px 32px', textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#ffffff', letterSpacing: 1 }}>Feedback Submitted</p>
          </div>
          <div style={{ padding: '40px 32px', textAlign: 'center' }}>
            <p style={{ fontSize: 18, color: '#1e293b', marginBottom: 12, fontWeight: 700 }}>✓ Already Submitted</p>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.7, margin: 0 }}>
              Your feedback has already been recorded. Thank you!
            </p>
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

  if (status === 'done') return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #eef3fc 0%, #e8f5e6 100%)', fontFamily: 'Arial, sans-serif', padding: '32px 16px' }}>
      <div style={{ maxWidth: 600, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <img src="http://estep.envirocarelabs.com/envirocare-logo.png" alt="Envirocare Labs" width={250} height={80}
            style={{ objectFit: 'contain', margin: '0 auto 8px', display: 'block' }} />
          <p style={{ margin: '0 0 2px', fontSize: 28, fontWeight: 'bold', letterSpacing: 2 }}>
            <span style={{ color: '#60ae56' }}>e</span><span style={{ color: '#2b57a5' }}>STEP</span>
          </p>
          <p style={{ margin: 0, fontSize: 12, color: '#4a6fa5', letterSpacing: 0.4 }}>
            Employee&apos;s Structured Tracking and Evaluation Platform
          </p>
        </div>
        <div style={{ background: '#ffffff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 16px rgba(0,0,0,0.10)' }}>
          <div style={{ background: 'linear-gradient(135deg, #60ae56 0%, #2b57a5 100%)', padding: '20px 32px', textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#ffffff', letterSpacing: 1 }}>Thank You!</p>
          </div>
          <div style={{ padding: '40px 32px', textAlign: 'center' }}>
            <p style={{ fontSize: 18, color: '#1e293b', marginBottom: 12, fontWeight: 700 }}>✓ Feedback Submitted</p>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.7, margin: 0 }}>
              Your feedback has been submitted successfully.
            </p>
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

  if (!info) return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #eef3fc 0%, #e8f5e6 100%)', fontFamily: 'Arial, sans-serif', padding: '32px 16px' }}>
      <div style={{ maxWidth: 600, margin: '0 auto', textAlign: 'center', paddingTop: 80 }}>
        <img src="http://estep.envirocarelabs.com/envirocare-logo.png" alt="Envirocare Labs" width={250} height={80}
          style={{ objectFit: 'contain', margin: '0 auto 8px', display: 'block' }} />
        <p style={{ margin: '0 0 2px', fontSize: 28, fontWeight: 'bold', letterSpacing: 2 }}>
          <span style={{ color: '#60ae56' }}>e</span><span style={{ color: '#2b57a5' }}>STEP</span>
        </p>
        <p style={{ margin: '8px 0 0', fontSize: 14, color: '#94a3b8' }}>Loading...</p>
      </div>
    </div>
  )

  const is90  = info.period === 90
  const is180 = info.period === 180
  const headerColor = HEADER_COLOR[info.period] ?? '#2b57a5'

  // Resolve approvals list (prefer array, fall back to legacy single field)
  const approvalEntries: ApprovalEntry[] =
    info.approvals && info.approvals.length > 0
      ? info.approvals
      : info.approverComments
        ? [{ approverName: info.approverName || 'Approver', approverEmail: '', approverComments: info.approverComments, approvedAt: info.approvedAt ?? '' }]
        : []

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #eef3fc 0%, #e8f5e6 100%)',
      fontFamily: 'Arial, sans-serif',
      padding: '32px 16px',
    }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>

        {/* Brand header — matches approve page exactly */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <img
            src="http://estep.envirocarelabs.com/envirocare-logo.png"
            alt="Envirocare Labs"
            width={250}
            height={80}
            style={{ objectFit: 'contain', margin: '0 auto 8px', display: 'block' }}
          />
          <p style={{ margin: '0 0 2px', fontSize: 28, fontWeight: 'bold', letterSpacing: 2 }}>
            <span style={{ color: '#60ae56' }}>e</span>
            <span style={{ color: '#2b57a5' }}>STEP</span>
          </p>
          <p style={{ margin: 0, fontSize: 12, color: '#4a6fa5', letterSpacing: 0.4 }}>
            Employee&apos;s Structured Tracking and Evaluation Platform
          </p>
        </div>

        {/* Main card */}
        <div style={{ background: '#ffffff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 16px rgba(0,0,0,0.10)' }}>

          {/* Banner */}
          <div style={{ background: 'linear-gradient(135deg, #60ae56 0%, #2b57a5 100%)', padding: '18px 40px', textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#ffffff', letterSpacing: 1 }}>
              {PERIOD_TITLE[info.period]} — Employee Feedback
            </p>
          </div>

          <div style={{ padding: '36px 40px' }}>

            <p style={{ fontSize: 16, color: '#1e293b', margin: '0 0 6px' }}>
              Hi <strong>{info.employeeName}</strong>,
            </p>
            <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.7, margin: '0 0 28px' }}>
              Your evaluation has been reviewed and approved. Please go through the assessment
              summary below and share your feedback.
            </p>

            {/* Employee info card */}
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderLeft: '4px solid #2b57a5', borderRadius: '0 8px 8px 0', padding: '16px 24px', marginBottom: 28 }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: '#1e40af', margin: '0 0 14px', letterSpacing: 0.5 }}>
                Employee Details
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px 24px' }}>
                {[
                  ['Employee Name', info.employeeName],
                  ['Employee Code', info.employeeCode],
                  ['Evaluator',     info.evaluatorName],
                ].map(([label, val]) => (
                  <div key={label}>
                    <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700, letterSpacing: 0.5, marginBottom: 2 }}>{label}</div>
                    <div style={{ fontSize: 13, color: '#1e293b', fontWeight: 600 }}>{val}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Evaluation card */}
            <p style={{ fontSize: 13, fontWeight: 700, color: '#374151', margin: '0 0 16px', letterSpacing: 0.5, borderBottom: '2px solid #e2e8f0', paddingBottom: 8 }}>
              Evaluation Summary
            </p>

            <div style={{ border: '1px solid #e5e7eb', borderRadius: 12, overflow: 'hidden', marginBottom: 28 }}>

              {/* Period header */}
              <div style={{ background: headerColor, color: '#ffffff', padding: '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{PERIOD_TITLE[info.period]}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, background: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: 999 }}>
                    ✓ Approved
                  </span>
                </div>
                <div style={{ textAlign: 'right', fontSize: 12, opacity: 0.75 }}>
                  {info.reviewDate  && <div>Review: {formatDate(info.reviewDate)}</div>}
                  {info.submittedAt && <div>Submitted: {formatDate(info.submittedAt)}</div>}
                </div>
              </div>

              {/* Score table */}
              {info.scores.length > 0 ? (
                is90  ? <ScoreTable90    scores={info.scores} /> :
                is180 ? <ScoreTable180   scores={info.scores} /> :
                        <ScoreTable30_60 scores={info.scores} period={info.period} />
              ) : (
                <p style={{ padding: '16px 24px', fontSize: 13, color: '#94a3b8', textAlign: 'center' }}>No score data.</p>
              )}

              {/* Approver Comments — all entries */}
              {approvalEntries.length > 0 && (
                <div style={{ borderTop: '1px solid #f3f4f6', padding: '16px 20px', background: '#fffbeb' }}>
                  {approvalEntries.map((entry, i) => (
                    <div key={i} style={{ display: 'flex', gap: 10, marginBottom: i < approvalEntries.length - 1 ? 14 : 0 }}>
                      <div style={{
                        width: 24, height: 24, borderRadius: '50%',
                        background: '#fde68a', color: '#92400e',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 11, fontWeight: 700, flexShrink: 0, marginTop: 2,
                      }}>
                        {i + 1}
                      </div>
                      <div>
                        <p style={{ fontSize: 12, fontWeight: 700, color: '#92400e', margin: '0 0 4px' }}>
                          {entry.approverName}
                          {entry.approvedAt && (
                            <span style={{ fontWeight: 400, color: '#94a3b8', marginLeft: 8 }}>
                              · {formatDate(entry.approvedAt)}
                            </span>
                          )}
                        </p>
                        <p style={{ fontSize: 13, color: '#374151', margin: 0, lineHeight: 1.7 }}>
                          {entry.approverComments}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Feedback form */}
            <div style={{ marginTop: 8, paddingTop: 28, borderTop: '2px solid #e2e8f0' }}>
              {is180 ? (
                <>
                  <p style={{ fontSize: 13, fontWeight: 700, color: '#374151', margin: '0 0 6px', letterSpacing: 0.5 }}>
                    Feedback on Your Evaluator
                  </p>
                  <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 20px', lineHeight: 1.7 }}>
                    Please rate how often the following statements are true of <strong>{info.evaluatorName}</strong>.
                  </p>
                  <form onSubmit={handleSubmit}>
                    {EMPLOYEE_FEEDBACK_180_QUESTIONS.map((q, i) => (
                      <div key={q.key} style={{ marginBottom: 24 }}>
                        <p style={{ fontSize: 14, color: '#1e293b', fontWeight: 600, margin: '0 0 10px' }}>
                          {i + 1}. {q.question}
                        </p>
                        <RatingScale
                          options={EMPLOYEE_FEEDBACK_180_SCALE}
                          value={ratings180[q.key]}
                          onChange={v => setRatings180(prev => ({ ...prev, [q.key]: v }))}
                        />
                      </div>
                    ))}

                    <div style={{ marginBottom: 8 }}>
                      <p style={{ fontSize: 14, color: '#1e293b', fontWeight: 600, margin: '0 0 10px' }}>
                        One thing my evaluator could do to support me better <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional)</span>
                      </p>
                      <textarea
                        rows={3}
                        value={supportSuggestion}
                        onChange={e => setSupportSuggestion(e.target.value)}
                        placeholder="Optional..."
                        style={{
                          width: '100%', border: '1px solid #d1d5db', borderRadius: 8,
                          padding: '12px 16px', fontSize: 14, fontFamily: 'Arial, sans-serif',
                          outline: 'none', resize: 'none', boxSizing: 'border-box',
                          lineHeight: 1.6, color: '#1e293b',
                        }}
                      />
                    </div>

                    {(formError || status === 'error') && (
                      <p style={{ color: '#ef4444', fontSize: 13, margin: '8px 0 0' }}>
                        {formError || 'Something went wrong. Please try again.'}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={status === 'loading'}
                      style={{
                        marginTop: 16, width: '100%', padding: '12px 0',
                        background: 'linear-gradient(135deg, #2b57a5 0%, #60ae56 100%)',
                        color: '#ffffff', border: 'none', borderRadius: 8,
                        fontSize: 14, fontWeight: 700, cursor: status === 'loading' ? 'not-allowed' : 'pointer',
                        opacity: status === 'loading' ? 0.6 : 1,
                        fontFamily: 'Arial, sans-serif',
                      }}
                    >
                      {status === 'loading' ? 'Submitting...' : 'Submit Feedback'}
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <p style={{ fontSize: 13, fontWeight: 700, color: '#374151', margin: '0 0 16px', letterSpacing: 0.5 }}>
                    Your Feedback
                  </p>
                  <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 16px', lineHeight: 1.7 }}>
                    Share your experience, what went well, and what could be improved.
                  </p>
                  <form onSubmit={handleSubmit}>
                    <textarea
                      rows={6}
                      value={feedback}
                      onChange={e => setFeedback(e.target.value)}
                      placeholder="Write your feedback here..."
                      required
                      style={{
                        width: '100%', border: '1px solid #d1d5db', borderRadius: 8,
                        padding: '12px 16px', fontSize: 14, fontFamily: 'Arial, sans-serif',
                        outline: 'none', resize: 'none', boxSizing: 'border-box',
                        lineHeight: 1.6, color: '#1e293b',
                      }}
                    />
                    {status === 'error' && (
                      <p style={{ color: '#ef4444', fontSize: 13, margin: '8px 0 0' }}>
                        Something went wrong. Please try again.
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={status === 'loading'}
                      style={{
                        marginTop: 16, width: '100%', padding: '12px 0',
                        background: 'linear-gradient(135deg, #2b57a5 0%, #60ae56 100%)',
                        color: '#ffffff', border: 'none', borderRadius: 8,
                        fontSize: 14, fontWeight: 700, cursor: status === 'loading' ? 'not-allowed' : 'pointer',
                        opacity: status === 'loading' ? 0.6 : 1,
                        fontFamily: 'Arial, sans-serif',
                      }}
                    >
                      {status === 'loading' ? 'Submitting...' : 'Submit Feedback'}
                    </button>
                  </form>
                </>
              )}
            </div>

          </div>

          {/* Footer */}
          <div style={{ background: '#f8fafc', borderTop: '1px solid #e2e8f0', padding: '20px 40px', textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: 12, color: '#94a3b8' }}>
              © {new Date().getFullYear()} Envirocare Labs. All rights reserved. — eSTEP
            </p>
            <p style={{ margin: '4px 0 0', fontSize: 11, color: '#cbd5e1' }}>
              This page is intended only for the employee it was sent to.
            </p>
          </div>

        </div>
      </div>
    </div>
  )
}