'use client'
import { useState } from 'react'
import { differenceInDays } from 'date-fns'

interface Evaluator {
  name:      string
  email:     string
  token30:   string
  token60:   string
  token90:   string
  token180:  string
  approvers: { name: string; email: string; approverToken: string }[]
}

interface Evaluation {
  evaluatorEmail:   string
  period:           number
  status:           'pending' | 'submitted' | 'approved'
  submittedAt?:     string
  approverComments?: string
  approvedAt?:      string
  approvals?: {                // ← ADD
    approverName:     string
    approverEmail:    string
    approverComments: string
    approvedAt:       string
  }[]
}

interface Props {
  employeeId:  string
  evaluators:  Evaluator[]
  evaluations: Evaluation[]
  joiningDate: string
  evalDate30?: string
  evalDate60?: string
  evalDate90?: string
  evalDate180?: string
  skippedPeriods?: number[]
  readOnly?:   boolean
}

const PERIODS = [30, 60, 90, 180] as const

const periodColors = {
  30: {
    bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700',
    btnBg: '#2b57a5', badge: 'bg-blue-50 border-blue-200 text-blue-700',
  },
  60: {
    bg: 'bg-indigo-50', border: 'border-indigo-200', text: 'text-indigo-700',
    btnBg: '#1e3f7a', badge: 'bg-indigo-50 border-indigo-200 text-indigo-700',
  },
  90: {
    bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700',
    btnBg: '#60ae56', badge: 'bg-green-50 border-green-200 text-green-700',
  },
  180: {
    bg: 'bg-teal-50', border: 'border-teal-200', text: 'text-teal-700',
    btnBg: '#0f766e', badge: 'bg-teal-50 border-teal-200 text-teal-700',
  },
}

// SVG icon helpers
const IconCheck = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
)
const IconClock = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <circle cx="12" cy="12" r="10" /><path strokeLinecap="round" d="M12 6v6l4 2" />
  </svg>
)
const IconAlert = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
  </svg>
)
const IconMail = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
)
const IconSpinner = ({ className }: { className?: string }) => (
  <svg className={`animate-spin ${className}`} fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
  </svg>
)

export default function ManualReminderPanel({
  employeeId, evaluators, evaluations,
  joiningDate, evalDate30, evalDate60, evalDate90, evalDate180,
  skippedPeriods = [], readOnly = false,
}: Props) {
  const [sending,          setSending]          = useState<string | null>(null)
  const [feedback,         setFeedback]         = useState<Record<string, { type: 'success' | 'error'; msg: string }>>({})
  const [sendingApprover,  setSendingApprover]  = useState<string | null>(null)
  const [approverFeedback, setApproverFeedback] = useState<Record<string, { type: 'success' | 'error'; msg: string }>>({})

  const getEvaluation = (email: string, period: number) =>
    evaluations.find(e => e.evaluatorEmail === email && e.period === period)

  const getToken = (ev: Evaluator, period: 30 | 60 | 90 | 180) =>
    ({ 30: ev.token30, 60: ev.token60, 90: ev.token90, 180: ev.token180 })[period]

  const getDueDate = (period: 30 | 60 | 90 | 180): Date => {
    const customDate = { 30: evalDate30, 60: evalDate60, 90: evalDate90, 180: evalDate180 }[period]
    if (customDate) return new Date(customDate)
    const d = new Date(joiningDate)
    d.setDate(d.getDate() + period)
    return d
  }

  const getOverdueDays = (period: 30 | 60 | 90 | 180): number => {
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const due   = getDueDate(period); due.setHours(0, 0, 0, 0)
    return differenceInDays(today, due)
  }

  const getLateSubmissionDays = (period: 30 | 60 | 90 | 180, submittedAt: string): number => {
    const sub = new Date(submittedAt); sub.setHours(0, 0, 0, 0)
    const due = getDueDate(period);   due.setHours(0, 0, 0, 0)
    return differenceInDays(sub, due)
  }

  const getDaysBetween = (from: string, to: string): number => {
    const a = new Date(from); a.setHours(0, 0, 0, 0)
    const b = new Date(to);   b.setHours(0, 0, 0, 0)
    return differenceInDays(b, a)
  }

  const handleSend = async (evaluator: Evaluator, period: 30 | 60 | 90 | 180) => {
    const key = `${evaluator.email}-${period}`
    setSending(key)
    setFeedback(p => ({ ...p, [key]: undefined as any }))

    try {
      const res  = await fetch(`/api/employees/${employeeId}/send-reminder`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          evaluatorEmail: evaluator.email,
          evaluatorToken: getToken(evaluator, period),
          evaluatorName:  evaluator.name,
          period,
        }),
      })
      const data = await res.json()
      setFeedback(p => ({
        ...p,
        [key]: {
          type: res.ok ? 'success' : 'error',
          msg:  res.ok ? `Sent to ${evaluator.email}` : (data.error ?? 'Failed to send reminder'),
        },
      }))
    } catch {
      setFeedback(p => ({ ...p, [key]: { type: 'error', msg: 'Network error. Try again.' } }))
    } finally {
      setSending(null)
    }
  }

  const handleSendApproverReminder = async (
    evaluator: Evaluator,
    period: 30 | 60 | 90 | 180,
    approver: { name: string; email: string; approverToken: string }
  ) => {
    const key = `approver-${evaluator.email}-${period}-${approver.email}`
    setSendingApprover(key)
    setApproverFeedback(p => ({ ...p, [key]: undefined as any }))

    try {
      const res = await fetch(`/api/employees/${employeeId}/send-approver-reminder`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          evaluatorEmail: evaluator.email,
          evaluatorName:  evaluator.name,
          approverEmail:  approver.email,
          approverName:   approver.name,
          approverToken:  approver.approverToken,
          period,
        }),
      })
      const data = await res.json()
      setApproverFeedback(p => ({
        ...p,
        [key]: {
          type: res.ok ? 'success' : 'error',
          msg:  res.ok ? `Sent to ${approver.email}` : (data.error ?? 'Failed to send reminder'),
        },
      }))
    } catch {
      setApproverFeedback(p => ({
        ...p,
        [key]: { type: 'error', msg: 'Network error. Try again.' },
      }))
    } finally {
      setSendingApprover(null)
    }
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Evaluators</h3>
      </div>

      <div className="space-y-5">
        {evaluators.map(evaluator => (
          <div key={evaluator.email} className="border border-gray-100 rounded-xl overflow-hidden">

            {/* Evaluator Header */}
            <div className="bg-gray-50 px-4 py-3 flex items-center gap-3 border-b border-gray-100">
              <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-bold text-gray-600">
                {evaluator.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-medium text-gray-900 text-sm">{evaluator.name}</p>
                <p className="text-xs text-gray-400">{evaluator.email}</p>
              </div>
            </div>

            {/* Period Columns */}
            <div className="grid grid-cols-4 divide-x divide-gray-100">
              {PERIODS.map(period => {
                const isSkipped   = skippedPeriods.includes(period)
                const evaluation  = getEvaluation(evaluator.email, period)
                const isSubmitted = evaluation?.status === 'submitted' || evaluation?.status === 'approved'
                const isApproved  = evaluation?.status === 'approved'
                const key         = `${evaluator.email}-${period}`
                const isSending   = sending === key
                const fb          = feedback[key]
                const colors      = periodColors[period]
                const overdueDays = getOverdueDays(period)
                const isOverdue   = !isSkipped && !isSubmitted && overdueDays > 0

                const lateDays = isSubmitted && evaluation?.submittedAt
                  ? getLateSubmissionDays(period, evaluation.submittedAt)
                  : 0

                return (
                  <div key={period} className={`p-4 flex flex-col gap-2.5 ${isSubmitted ? 'bg-gray-50/60' : ''}`}>

                    {/* Period Badge */}
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border w-fit ${colors.badge}`}>
                      {period}-Day
                    </span>

                    {/* Status */}
                    <div className="text-xs min-h-[36px]">
                      {isSubmitted ? (
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1 text-green-600 font-semibold">
                            <IconCheck className="w-3 h-3" /> Submitted
                          </div>

                          {evaluation?.submittedAt && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-gray-400">
                                {new Date(evaluation.submittedAt).toLocaleDateString('en-IN', {
                                  day: '2-digit', month: 'short', year: 'numeric',
                                })}
                              </span>
                              {lateDays > 0 && (
                                <span className="bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full font-medium text-xs whitespace-nowrap">
                                  {lateDays}d late
                                </span>
                              )}
                              {lateDays === 0 && (
                                <span className="bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full font-medium text-xs whitespace-nowrap">
                                  On time
                                </span>
                              )}
                              {lateDays < 0 && (
                                <span className="bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full font-medium text-xs whitespace-nowrap">
                                  {Math.abs(lateDays)}d early
                                </span>
                              )}
                            </div>
                          )}

                          {/* Always show approvers list after submission */}
{evaluator.approvers?.length > 0 && (
  <div className="mt-1.5 space-y-1 border-t border-gray-100 pt-1.5">
    {(() => {
      // Sort by order field if present, else by index
      const sorted = [...evaluator.approvers]
        .map((ap, i) => ({ ...ap, order: (ap as any).order ?? i + 1 }))
        .sort((a, b) => a.order - b.order)

      return sorted.map((ap, i) => {
        const hasApproved = evaluation?.approvals?.some(
          a => a.approverEmail === ap.email
        )
        const approvalEntry = evaluation?.approvals?.find(
          a => a.approverEmail === ap.email
        )
        // Sequential: prior approvers approved but this one hasn't
        const priorsDone = sorted
          .filter(x => x.order < ap.order)
          .every(x => evaluation?.approvals?.some(a => a.approverEmail === x.email))
        const isNext = !hasApproved && priorsDone && isSubmitted && !isApproved

        return (
          <div key={i} className="flex items-start gap-1.5">
            <div className={`w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
              hasApproved ? 'bg-green-200 text-green-700' :
              isNext      ? 'bg-orange-200 text-orange-700' :
                            'bg-gray-200 text-gray-500'
            }`}>
              {ap.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1 flex-wrap">
                <p className="text-xs font-medium text-gray-700 truncate">{ap.name}</p>
                {hasApproved ? (
                  <span className="text-xs bg-green-100 text-green-700 px-1 py-0 rounded-full font-medium whitespace-nowrap">
                    ✓ Approved
                  </span>
                ) : isNext ? (
                  <span className="text-xs bg-orange-100 text-orange-600 px-1 py-0 rounded-full font-medium whitespace-nowrap">
                    ⏳ Pending
                  </span>
                ) : (
                  <span className="text-xs bg-gray-100 text-gray-400 px-1 py-0 rounded-full font-medium whitespace-nowrap">
                    Waiting
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-400 truncate">{ap.email}</p>
              {hasApproved && approvalEntry?.approverComments && (
                <p className="text-xs text-gray-500 italic border-l-2 border-green-200 pl-1.5 mt-0.5 leading-relaxed">
                  &ldquo;{approvalEntry.approverComments}&rdquo;
                </p>
              )}
            </div>
          </div>
        )
      })
    })()}
  </div>
)}

{/* Overall approval status chip */}
{!isApproved && isSubmitted && (
  <span className="inline-flex items-center gap-1 bg-yellow-50 text-yellow-600 border border-yellow-200 px-1.5 py-0.5 rounded-full font-medium text-xs whitespace-nowrap mt-0.5">
    <IconClock className="w-3 h-3" /> Awaiting Approval
  </span>
)}

{/* Approved metadata (date + days since submission) */}
{isApproved && evaluation?.approvedAt && (
  <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
    <span className="inline-flex items-center gap-1 bg-orange-50 text-orange-600 border border-orange-200 px-1.5 py-0.5 rounded-full font-medium text-xs whitespace-nowrap">
      <IconCheck className="w-3 h-3" /> Approved
    </span>
    <span className="text-gray-400 text-xs">
      {new Date(evaluation.approvedAt).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
      })}
    </span>
  </div>
)}
{isApproved && evaluation?.approvedAt && evaluation?.submittedAt && (() => {
  const days = getDaysBetween(evaluation.submittedAt!, evaluation.approvedAt!)
  return (
    <p className="text-xs text-gray-400">
      {days === 0 ? 'Approved same day' : `Approved ${days}d after submission`}
    </p>
  )
})()}
                        </div>
                      ) : isSkipped ? (
                        <div className="flex items-center gap-1 text-gray-400 font-semibold italic">
                          Skipped
                        </div>
                      ) : isOverdue ? (
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1 text-red-500 font-semibold">
                            <IconAlert className="w-3 h-3" /> Overdue
                          </div>
                          <p className="text-red-400 font-medium">
                            by {overdueDays} day{overdueDays !== 1 ? 's' : ''}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1 text-yellow-600 font-semibold">
                            <IconClock className="w-3 h-3" /> Pending
                          </div>
                          {overdueDays < 0 && (
                            <p className="text-gray-400">
                              Due in {Math.abs(overdueDays)} day{Math.abs(overdueDays) !== 1 ? 's' : ''}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Send Button */}
                    {!readOnly && (
                      <button
                        onClick={() => handleSend(evaluator, period)}
                        disabled={isSubmitted || isSending || isSkipped}
                        title={isSkipped ? 'This stage was skipped for this employee' : isSubmitted ? 'Evaluation already submitted' : `Send ${period}-day reminder`}
                        className="w-full py-2 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 disabled:cursor-not-allowed"
                        style={
                          isSkipped || isSubmitted
                            ? { backgroundColor: '#f3f4f6', color: '#9ca3af' }
                            : isSending
                            ? { backgroundColor: '#e5e7eb', color: '#9ca3af' }
                            : { backgroundColor: colors.btnBg, color: '#fff' }
                        }
                      >
                        {isSending ? (
                          <><IconSpinner className="w-3 h-3" /> Sending...</>
                        ) : isSkipped ? (
                          'Skipped'
                        ) : isSubmitted ? (
                          'Submitted'
                        ) : (
                          <><IconMail className="w-3 h-3" />{isOverdue ? 'Send Overdue Reminder' : 'Send Reminder'}</>
                        )}
                      </button>
                    )}

                    {/* ✅ THIS WAS MISSING — Feedback message for send reminder */}
                    {fb && (
                      <div className={`flex items-start gap-1.5 text-xs px-2 py-1.5 rounded-lg ${
                        fb.type === 'success'
                          ? 'bg-green-50 text-green-700 border border-green-200'
                          : 'bg-red-50 text-red-600 border border-red-200'
                      }`}>
                        {fb.type === 'success'
                          ? <IconCheck className="w-3 h-3 mt-0.5 shrink-0" />
                          : <IconAlert className="w-3 h-3 mt-0.5 shrink-0" />
                        }
                        <span>{fb.msg}</span>
                      </div>
                    )}

                    {/* Approvers Section */}
                    {evaluator.approvers?.length > 0 && (
                      <div className="border-t border-gray-100 pt-2.5 mt-1 space-y-2">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Approver Reminders</p>

                        {evaluator.approvers.map((ap, apIdx) => {
                          const apKey             = `approver-${evaluator.email}-${period}-${ap.email}`
                          const isApproverSending = sendingApprover === apKey
                          const apFb              = approverFeedback[apKey]
                          const hasApproved       = evaluation?.approvals?.some(a => a.approverEmail === ap.email)

                          return (
                            <div key={apIdx} className="space-y-1">

                              {/* Approver identity */}
                              <div className="flex items-center gap-1.5">
                                <div className="w-4 h-4 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-500 shrink-0">
                                  {ap.name.charAt(0).toUpperCase()}
                                </div>
                                <p className="text-xs text-gray-600 font-medium truncate">{ap.name}</p>
                              </div>

                              {/* Send approver reminder button */}
                              {!readOnly && !hasApproved && (
                                <button
                                  onClick={() => handleSendApproverReminder(evaluator, period, ap)}
                                  disabled={!isSubmitted || isApproverSending}
                                  title={!isSubmitted ? 'Evaluation must be submitted first' : `Send approval reminder to ${ap.name}`}
                                  className="w-full py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 disabled:cursor-not-allowed"
                                  style={
                                    !isSubmitted
                                      ? { backgroundColor: '#f3f4f6', color: '#9ca3af' }
                                      : isApproverSending
                                      ? { backgroundColor: '#e5e7eb', color: '#9ca3af' }
                                      : { backgroundColor: '#f59e0b', color: '#fff' }
                                  }
                                >
                                  {isApproverSending ? (
                                    <><IconSpinner className="w-3 h-3" /> Sending...</>
                                  ) : (
                                    <><IconMail className="w-3 h-3" /> Send Approval Reminder</>
                                  )}
                                </button>
                              )}

                              {/* Approver feedback */}
                              {apFb && (
                                <div className={`flex items-start gap-1.5 text-xs px-2 py-1.5 rounded-lg ${
                                  apFb.type === 'success'
                                    ? 'bg-green-50 text-green-700 border border-green-200'
                                    : 'bg-red-50 text-red-600 border border-red-200'
                                }`}>
                                  {apFb.type === 'success'
                                    ? <IconCheck className="w-3 h-3 mt-0.5 shrink-0" />
                                    : <IconAlert className="w-3 h-3 mt-0.5 shrink-0" />
                                  }
                                  <span>{apFb.msg}</span>
                                </div>
                              )}
                            </div>
                          )
                        })}

                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}