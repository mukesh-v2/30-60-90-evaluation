'use client'
import { use, useEffect, useState } from 'react'
import { ScoreTable30_60, ScoreTable90, type ParameterScore } from '@/components/evaluations/ScoreTables'
import { formatDate } from '@/lib/utils/dateUtils'

const HEADER_COLOR: Record<number, string> = {
  30: 'bg-blue-600',
  60: 'bg-purple-600',
  90: 'bg-green-700',
}

const PERIOD_TITLE: Record<number, string> = {
  30: 'One Month Evaluation',
  60: 'Second Month Evaluation',
  90: 'Third Month Evaluation',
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
  evaluatorName:    string
  evaluatorEmail:   string
  scores:           ParameterScore[]
  approverName:     string
  approverComments: string
  approvals?:       ApprovalEntry[]    // ← ADD THIS
  reviewDate?:      string
  submittedAt?:     string
  approvedAt?:      string
}

export default function EmployeeFeedbackPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)

  const [info, setInfo]         = useState<PageInfo | null>(null)
  const [feedback, setFeedback] = useState('')
  const [status, setStatus]     = useState<'idle' | 'loading' | 'done' | 'error' | 'used'>('idle')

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
    setStatus('loading')
    const res = await fetch(`/api/employee-feedback/${token}`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ feedback }),
    })
    setStatus(res.ok ? 'done' : 'error')
  }

  if (status === 'used') return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#eef3fc] to-[#e8f5e6]">
      <div className="bg-white rounded-2xl shadow-lg p-10 max-w-md text-center">
        <p className="text-2xl font-bold text-[#60ae56] mb-2">✓ Already Submitted</p>
        <p className="text-gray-500">Your feedback has already been recorded. Thank you!</p>
      </div>
    </div>
  )

  if (status === 'done') return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#eef3fc] to-[#e8f5e6]">
      <div className="bg-white rounded-2xl shadow-lg p-10 max-w-md text-center">
        <p className="text-2xl font-bold text-[#60ae56] mb-2">✓ Thank You!</p>
        <p className="text-gray-500">Your feedback has been submitted successfully.</p>
      </div>
    </div>
  )

  if (!info) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-400">Loading...</p>
    </div>
  )

  const is90 = info.period === 90

  return (
    <div className="min-h-screen bg-white p-4 py-10">
      <div className="max-w-4xl mx-auto space-y-5">

        {/* Brand Header */}
        <div className="bg-gradient-to-br from-[#eef3fc] to-[#e8f5e6] rounded-2xl shadow-sm border border-gray-100 px-6 py-5 flex items-center gap-4">
          <img src="http://estep.envirocarelabs.com/envirocare-logo.png" alt="Envirocare Labs" width="225" height="60" />
          <div>
            <p className="text-xl font-bold leading-tight">
              <span style={{ color: '#60ae56' }}>e</span>
              <span style={{ color: '#2b57a5' }}>STEP</span>
            </p>
            <p className="text-xs text-gray-400">Structured Tracking &amp; Evaluation Platform</p>
          </div>
        </div>

        {/* Evaluator + Evaluation card — mirrors EvaluationSummary exactly */}
        <div>
          {/* Evaluator header row */}
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center text-sm font-bold text-gray-600 flex-shrink-0">
              {info.evaluatorName.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-gray-900">{info.evaluatorName}</p>
              <p className="text-xs text-gray-400">{info.evaluatorEmail}</p>
            </div>
            <span className="ml-auto text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
              1 evaluation · 1 approved
            </span>
          </div>

          {/* Evaluation card */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden ml-12">

            {/* Period header */}
            <div className={`${HEADER_COLOR[info.period]} text-white px-5 py-3 flex items-center justify-between`}>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-sm">{PERIOD_TITLE[info.period]}</p>
                <span className="text-xs font-semibold bg-white/20 px-2 py-0.5 rounded-full">
                  ✓ Approved
                </span>
              </div>
              <div className="text-right text-xs opacity-75 space-y-0.5">
                {info.reviewDate  && <p>Review: {formatDate(info.reviewDate)}</p>}
                {info.submittedAt && <p>Submitted: {formatDate(info.submittedAt)}</p>}
              </div>
            </div>

            {/* Score table */}
            {info.scores.length > 0 ? (
              is90
                ? <ScoreTable90    scores={info.scores} />
                : <ScoreTable30_60 scores={info.scores} period={info.period} />
            ) : (
              <p className="px-6 py-4 text-sm text-gray-400 text-center">No score data.</p>
            )}

            {/* Approver Comments — all approvers from approvals[] */}
{(() => {
  const entries: ApprovalEntry[] =
    info.approvals && info.approvals.length > 0
      ? info.approvals
      : info.approverComments
        ? [{ approverName: info.approverName || 'Approver', approverEmail: '', approverComments: info.approverComments, approvedAt: info.approvedAt ?? '' }]
        : []

  if (entries.length === 0) return null

  return (
    <div className="border-t border-gray-100 px-5 py-4 bg-orange-50/50 space-y-3">
      {entries.map((entry, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="w-6 h-6 rounded-full bg-orange-200 flex items-center justify-center text-xs font-bold text-orange-700 shrink-0 mt-0.5">
            {i + 1}
          </div>
          <div className="flex-1">
            <p className="text-xs font-semibold text-orange-700 mb-0.5">
              {entry.approverName}
              {entry.approvedAt && (
                <span className="ml-2 font-normal text-gray-400">
                  · {formatDate(entry.approvedAt)}
                </span>
              )}
            </p>
            {entry.approverEmail && (
              <p className="text-xs text-gray-400 mb-1">{entry.approverEmail}</p>
            )}
            <p className="text-sm text-gray-700 leading-relaxed">
              {entry.approverComments}
            </p>
          </div>
        </div>
      ))}
    </div>
  )
})()}
          </div>
        </div>

        {/* Feedback Form */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <p className="text-xs font-bold text-gray-400 tracking-wide">Your Feedback</p>
            <p className="text-sm text-gray-500 mt-1">
              Share your experience, what went well, and what could be improved.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <textarea
              rows={6}
              value={feedback}
              onChange={e => setFeedback(e.target.value)}
              placeholder="Write your feedback here..."
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm
                         focus:ring-2 focus:ring-[#60ae56] focus:border-transparent outline-none resize-none"
              required
            />
            {status === 'error' && (
              <p className="text-red-500 text-sm">Something went wrong. Please try again.</p>
            )}
            <button
              type="submit"
              disabled={status === 'loading'}
              className="w-full py-3 rounded-xl font-bold text-white text-sm
                         bg-gradient-to-r from-[#2b57a5] to-[#60ae56]
                         hover:opacity-90 transition disabled:opacity-50"
            >
              {status === 'loading' ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </form>
        </div>

      </div>
    </div>
  )
}