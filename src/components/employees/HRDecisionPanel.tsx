'use client'
import { useState } from 'react'

type Decision = 'continue_probation' | 'discontinue_services' | 'exceeds_expectations'

interface Evaluation {
  period:         number
  status:         string
  evaluatorEmail: string
}

interface Props {
  employeeId:  string
  evaluators:  { email: string }[]
  evaluations: Evaluation[]
  hrDecision?: Decision | null
  hrRemarks?:  string
  readOnly?:   boolean
}

const DECISION_CONFIG: Record<Decision, {
  label:       string
  icon:        string
  selected:    string
  hover:       string
  badgeBg:     string
  badgeText:   string
}> = {
  exceeds_expectations: {
    label:     'Exceeds Expectations',
    icon:      '★',
    selected:  'border-purple-500 bg-purple-50 text-purple-700',
    hover:     'hover:border-purple-300',
    badgeBg:   'bg-purple-100',
    badgeText: 'text-purple-700',
  },
  continue_probation: {
    label:     'Continue Probation',
    icon:      '✓',
    selected:  'border-green-500 bg-green-50 text-green-700',
    hover:     'hover:border-green-300',
    badgeBg:   'bg-green-100',
    badgeText: 'text-green-700',
  },
  discontinue_services: {
    label:     'Discontinue Services',
    icon:      '✗',
    selected:  'border-red-500 bg-red-50 text-red-700',
    hover:     'hover:border-red-300',
    badgeBg:   'bg-red-100',
    badgeText: 'text-red-700',
  },
}

export default function HRDecisionPanel({
  employeeId,
  evaluators,
  evaluations,
  hrDecision: initDecision,
  hrRemarks:  initRemarks,
  readOnly = false,
}: Props) {
  const [decision,    setDecision]    = useState<Decision | null>(initDecision ?? null)
  const [remarks,     setRemarks]     = useState(initRemarks ?? '')
  const [saving,      setSaving]      = useState(false)
  const [saved,       setSaved]       = useState(false)
  const [error,       setError]       = useState('')
  const [showConfirm, setShowConfirm] = useState(false)

  const submitted90Emails = evaluations
    .filter(e => e.period === 90 && (e.status === 'submitted' || e.status === 'approved'))
    .map(e => e.evaluatorEmail.toLowerCase())

  const allEvaluatorsDone = evaluators.every(
    ev => submitted90Emails.includes(ev.email.toLowerCase())
  )

  const handleSaveClick = () => {
    if (!decision) { setError('Please select a decision first.'); return }
    setError('')
    setShowConfirm(true)
  }

  const handleConfirm = async (sendEmail: boolean) => {
    setShowConfirm(false)
    setSaving(true)
    const res = await fetch(`/api/employees/${employeeId}`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        hrDecision:       decision,
        hrRemarks:        remarks,
        sendDecisionEmail: sendEmail,
      }),
    })
    if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 3000) }
    else { const d = await res.json(); setError(d.error || 'Save failed') }
    setSaving(false)
  }

  // ── PDF read-only ─────────────────────────────────────────────────────────
  if (readOnly) {
    const cfg = decision ? DECISION_CONFIG[decision] : null
    return (
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">HR Decision</h2>
        {cfg && decision ? (
          <div>
            <div className={`inline-block px-4 py-2 rounded-lg font-semibold text-sm mb-3
              ${cfg.badgeBg} ${cfg.badgeText}`}>
              {cfg.icon} {cfg.label}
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

  // ── Pending evaluators ────────────────────────────────────────────────────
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
    <>
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-1">HR Decision</h2>
        <p className="text-sm text-gray-400 mb-4">
          All 90-day evaluations are complete. Select a decision and add remarks.
        </p>

        {/* Decision buttons */}
        <div className="flex gap-3 mb-4">
          {(Object.entries(DECISION_CONFIG) as [Decision, typeof DECISION_CONFIG[Decision]][]).map(
            ([key, cfg]) => (
              <button
                key={key}
                onClick={() => setDecision(key)}
                className={`flex-1 py-3 rounded-xl font-semibold text-sm border-2 transition
                  ${decision === key
                    ? cfg.selected
                    : `border-gray-200 text-gray-500 ${cfg.hover}`}`}
              >
                {cfg.icon} {cfg.label}
              </button>
            )
          )}
        </div>

        {/* Remarks */}
        <textarea
          value={remarks}
          onChange={e => setRemarks(e.target.value)}
          placeholder="Add HR remarks..."
          rows={3}
          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm
            focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none
            resize-none mb-4"
        />

        {error && <p className="text-red-500 text-sm mb-3">{error}</p>}

        <button
          onClick={handleSaveClick}
          disabled={saving}
          className="btn-primary disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {saving ? 'Saving…' : saved ? '✓ Saved' : 'Save Decision'}
        </button>

        <p className="text-xs text-gray-400 mt-3">Only HR can see and modify this decision.</p>
      </div>

      {/* ── Confirmation Modal ───────────────────────────────────────────── */}
      {showConfirm && decision && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">

            {/* Icon */}
            <div className="flex items-center justify-center w-14 h-14 rounded-full bg-blue-50 mx-auto mb-4">
              <span className="text-2xl">📧</span>
            </div>

            <h3 className="text-lg font-bold text-gray-900 text-center mb-2">
              Send Evaluation Summary?
            </h3>

            {/* Selected decision preview */}
            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold
              mx-auto flex mb-4 w-fit
              ${DECISION_CONFIG[decision].badgeBg} ${DECISION_CONFIG[decision].badgeText}`}>
              {DECISION_CONFIG[decision].icon} {DECISION_CONFIG[decision].label}
            </div>

            <p className="text-sm text-gray-500 text-center mb-6 leading-relaxed">
              Would you like to send the final evaluation summary email to the employee?
              {decision === 'exceeds_expectations' && (
                <span className="block mt-1 text-yellow-700 font-medium">
                  ★ A special congratulatory email will be sent.
                </span>
              )}
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => handleConfirm(false)}
                className="flex-1 py-2.5 rounded-xl border-2 border-gray-200 text-gray-600
                           font-semibold text-sm hover:border-gray-300 transition"
              >
                Save Only
              </button>
              <button
                onClick={() => handleConfirm(true)}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white
                           font-semibold text-sm hover:bg-blue-700 transition"
              >
                Save &amp; Send Email
              </button>
            </div>

            <button
              onClick={() => setShowConfirm(false)}
              className="mt-3 w-full text-xs text-gray-400 hover:text-gray-500 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  )
}