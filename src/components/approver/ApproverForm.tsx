'use client'

import { useState } from 'react'
import Image from 'next/image'

interface EvalItem {
  id: string
  period: 30 | 60 | 90 | 180
}

interface Props {
  employeeId:    string
  approverEmail: string
  approverToken: string
  evaluations:   EvalItem[]   // ← changed from evaluationIds: string[]
}

const PERIOD_LABELS: Record<number, string> = {
  30:  'One Month (30-Day)',
  60:  'Two Month (60-Day)',
  90:  'Three Month (90-Day)',
  180: 'Six Month (180-Day)',
}

type ApproverRecommendation180 =
  | 'confirm_on_roll'
  | 'extend'
  | 'pip'
  | 'discontinue'
  | 'leaves_to_be_started'

const RECOMMENDATION_180_OPTIONS: { value: ApproverRecommendation180; label: string }[] = [
  { value: 'confirm_on_roll',      label: 'Confirm on roll' },
  { value: 'leaves_to_be_started', label: 'Leaves to be Started' },
  { value: 'extend',               label: 'Extend' },
  { value: 'pip',                  label: 'PIP' },
  { value: 'discontinue',          label: 'Discontinue' },
]

export default function ApproverForm({
  employeeId,
  approverEmail,
  approverToken,
  evaluations,
}: Props) {
  const [comments, setComments] = useState<Record<string, string>>(
    Object.fromEntries(evaluations.map(e => [e.id, '']))
  )
  // 180-day only — the Approver's recommendation
  const [recommendations, setRecommendations] = useState<Record<string, ApproverRecommendation180 | ''>>(
    Object.fromEntries(evaluations.filter(e => e.period === 180).map(e => [e.id, '']))
  )
  // 180-day only — required when the recommendation is "Extend"
  const [extensionReasons, setExtensionReasons] = useState<Record<string, string>>(
    Object.fromEntries(evaluations.filter(e => e.period === 180).map(e => [e.id, '']))
  )
  const [saving, setSaving]   = useState(false)
  const [done,   setDone]     = useState(false)
  const [error,  setError]    = useState('')

  const handleApprove = async () => {
    const missing = evaluations.filter(e => !comments[e.id]?.trim())
    if (missing.length > 0) {
      setError(`Please enter comments for: ${missing.map(e => `${e.period}-day evaluation`).join(', ')}`)
      return
    }
    const missingRecommendation = evaluations.filter(e => e.period === 180 && !recommendations[e.id])
    if (missingRecommendation.length > 0) {
      setError('Please select a recommendation for the 6-month evaluation.')
      return
    }
    const missingExtensionReason = evaluations.filter(
      e => e.period === 180 && recommendations[e.id] === 'extend' && !extensionReasons[e.id]?.trim()
    )
    if (missingExtensionReason.length > 0) {
      setError('Please enter the reason for extension of probation.')
      return
    }
    setSaving(true)
    setError('')

    try {
      // Submit each evaluation separately so comments are scoped correctly
      for (const ev of evaluations) {
        const res = await fetch(`/api/approve/${approverToken}`, {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({
            approverEmail,
            approverComments: comments[ev.id].trim(),
            evaluationIds:    [ev.id],   // ← one ID at a time
            ...(ev.period === 180 ? {
              additionalResponses: {
                recommendation: recommendations[ev.id],
                ...(recommendations[ev.id] === 'extend' ? { extensionReason: extensionReasons[ev.id].trim() } : {}),
              },
            } : {}),
          }),
        })
        if (!res.ok) {
          const d = await res.json()
          throw new Error(d.error || 'Approval failed')
        }
      }
      setDone(true)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (done) {
    return (
      <div className="card text-center py-12">
        <div className="flex flex-col items-center mb-6">
          <Image src="/envirocare-logo.png" alt="Envirocare Labs" width={203} height={56} className="object-contain mb-3" />
          <p className="text-xl font-bold">
            <span style={{ color: '#60ae56' }}>e</span>
            <span style={{ color: '#2b57a5' }}>STEP</span>
          </p>
        </div>
        <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: '#e8f5e6', border: '2px solid #60ae56' }}>
          <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="#60ae56" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-xl font-bold mb-2" style={{ color: '#2b57a5' }}>Evaluation Approved</h2>
        <p className="text-gray-500 text-sm max-w-sm mx-auto">Your comments have been saved and the evaluation has been marked as approved.</p>
        <p className="text-xs text-gray-300 mt-8">Envirocare Labs &mdash; Analysis and Beyond</p>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="flex items-start gap-3 mb-6">
        <div className="w-1 self-stretch rounded-full flex-shrink-0" style={{ backgroundColor: '#2b57a5' }} />
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Approver Comments</h2>
          <p className="text-sm text-gray-400 mt-0.5">Enter your comments for each evaluation before approving.</p>
        </div>
      </div>

      {evaluations.map(ev => (
        <div key={ev.id} className="mb-6">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            {PERIOD_LABELS[ev.period] ?? `${ev.period}-Day`} Evaluation
          </label>
          <textarea
            value={comments[ev.id] ?? ''}
            onChange={e => setComments(prev => ({ ...prev, [ev.id]: e.target.value }))}
            placeholder={`Enter your comments for the ${ev.period}-day evaluation...`}
            rows={4}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none resize-none transition"
            style={{ outlineColor: '#2b57a5' }}
            onFocus={e  => (e.target.style.borderColor = '#2b57a5')}
            onBlur={e   => (e.target.style.borderColor = '#e5e7eb')}
          />

          {ev.period === 180 && (
            <div className="mt-3">
              <label className="block text-xs font-semibold text-gray-500 mb-2">Your Recommendation</label>
              <div className="flex flex-wrap gap-3">
                {RECOMMENDATION_180_OPTIONS.map(opt => (
                  <label key={opt.value} className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer select-none">
                    <input
                      type="radio"
                      name={`recommendation-${ev.id}`}
                      checked={recommendations[ev.id] === opt.value}
                      onChange={() => setRecommendations(prev => ({ ...prev, [ev.id]: opt.value }))}
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
              {recommendations[ev.id] === 'extend' && (
                <textarea
                  value={extensionReasons[ev.id] ?? ''}
                  onChange={e => setExtensionReasons(prev => ({ ...prev, [ev.id]: e.target.value }))}
                  placeholder="Reason for extension of probation... (required)"
                  rows={2}
                  className="w-full mt-3 border border-orange-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-400 resize-none"
                />
              )}
            </div>
          )}
        </div>
      ))}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-lg mb-4">
          {error}
        </div>
      )}

      <button
        onClick={handleApprove}
        disabled={saving}
        className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white transition disabled:opacity-60 disabled:cursor-not-allowed"
        style={{ backgroundColor: '#2b57a5' }}
      >
        {saving ? (
          <>
            <svg className="w-4 h-4 animate-spin flex-shrink-0" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Saving...
          </>
        ) : (
          <>
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            Approve All Evaluations
          </>
        )}
      </button>
    </div>
  )
}