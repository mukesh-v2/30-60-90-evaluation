'use client'
import { useState } from 'react'

interface Evaluation {
  period: number
  status: string
  evaluatorEmail: string
}

interface Props {
  employeeId:   string
  evaluators:   { email: string }[]
  evaluations:  Evaluation[]
  hrDecision?:  'continue_probation' | 'discontinue_services' | null
  hrRemarks?:   string
  readOnly?:    boolean   // ← NEW: true when rendering for PDF
}

export default function HRDecisionPanel({
  employeeId,
  evaluators,
  evaluations,
  hrDecision: initDecision,
  hrRemarks:  initRemarks,
  readOnly = false,         // ← NEW
}: Props) {
  const [decision, setDecision] = useState<'continue_probation' | 'discontinue_services' | null>(
    initDecision ?? null
  )
  const [remarks,  setRemarks]  = useState(initRemarks ?? '')
  const [saving,   setSaving]   = useState(false)
  const [saved,    setSaved]    = useState(false)
  const [error,    setError]    = useState('')

  const submitted90Emails = evaluations
  .filter(e => e.period === 90 && (e.status === 'submitted' || e.status === 'approved'))
  .map(e => e.evaluatorEmail.toLowerCase())

  const allEvaluatorsDone = evaluators.every(
    ev => submitted90Emails.includes(ev.email.toLowerCase())
  )

  const handleSave = async () => {
    if (!decision) { setError('Please select a decision first.'); return }
    setSaving(true); setError('')
    const res = await fetch(`/api/employees/${employeeId}`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ hrDecision: decision, hrRemarks: remarks }),
    })
    if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 3000) }
    else { const d = await res.json(); setError(d.error || 'Save failed') }
    setSaving(false)
  }

  // ── PDF read-only view ────────────────────────────────────────────────────
  if (readOnly) {
    return (
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">HR Decision</h2>
        {decision ? (
          <div>
            <div className={`inline-block px-4 py-2 rounded-lg font-semibold text-sm mb-3
              ${decision === 'continue_probation'
                ? 'bg-green-100 text-green-700'
                : 'bg-red-100 text-red-700'}`}>
              {decision === 'continue_probation'
                ? '✓ Continue Probation'
                : '✗ Discontinue Services'}
            </div>
            {remarks && (
              <p className="text-sm text-gray-600 mt-2">
                <span className="font-semibold">Remarks: </span>{remarks}
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-gray-400">No HR decision recorded yet.</p>
        )}
      </div>
    )
  }

  // ── Not all 90-day evals done yet ────────────────────────────────────────
  if (!allEvaluatorsDone) {
    const pending = evaluators.filter(
      ev => !submitted90Emails.includes(ev.email.toLowerCase())
    )
    return (
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">HR Decision</h2>
        <p className="text-sm text-gray-400 mb-3">
          Available once all evaluators submit their 90-day evaluation.
        </p>
        <ul className="text-sm text-gray-500 space-y-1">
          {pending.map(ev => (
            <li key={ev.email} className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-orange-400 inline-block" />
              {ev.email} — pending
            </li>
          ))}
        </ul>
      </div>
    )
  }

  // ── Full interactive panel ────────────────────────────────────────────────
  return (
    <div className="card">
      <h2 className="text-lg font-semibold text-gray-900 mb-1">HR Decision</h2>
      <p className="text-sm text-gray-400 mb-4">
        All 90-day evaluations are complete. Select a decision and add remarks.
      </p>

      {/* Decision buttons */}
      <div className="flex gap-3 mb-4">
        <button
          onClick={() => setDecision('continue_probation')}
          className={`flex-1 py-3 rounded-xl font-semibold text-sm border-2 transition
            ${decision === 'continue_probation'
              ? 'border-green-500 bg-green-50 text-green-700'
              : 'border-gray-200 text-gray-500 hover:border-green-300'}`}
        >
          ✓ Continue Probation
        </button>
        <button
          onClick={() => setDecision('discontinue_services')}
          className={`flex-1 py-3 rounded-xl font-semibold text-sm border-2 transition
            ${decision === 'discontinue_services'
              ? 'border-red-500 bg-red-50 text-red-700'
              : 'border-gray-200 text-gray-500 hover:border-red-300'}`}
        >
          ✗ Discontinue Services
        </button>
      </div>

      {/* Remarks */}
      <textarea
        value={remarks}
        onChange={e => setRemarks(e.target.value)}
        placeholder="Add HR remarks (optional)..."
        rows={3}
        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm
          focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none
          resize-none mb-4"
      />

      {error && <p className="text-red-500 text-sm mb-3">{error}</p>}

      {/* Save button */}
      <button
        onClick={handleSave}
        disabled={saving}
        className="btn-primary disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {saving ? 'Saving…' : saved ? '✓ Saved' : 'Save Decision'}
      </button>

      <p className="text-xs text-gray-400 mt-3">Only HR can see and modify this decision.</p>
    </div>
  )
}