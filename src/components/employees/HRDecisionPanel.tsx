'use client'
import { useState, type ReactNode } from 'react'

function IconHourglass({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 3h12M6 21h12M7 3c0 5 5 6.5 5 9s-5 4-5 9m10-18c0 5-5 6.5-5 9s5 4 5 9" />
    </svg>
  )
}

function IconMail({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  )
}

type Decision90  = 'continue_probation' | 'discontinue_services' | 'exceeds_expectations'
type Decision180 = 'confirm_employment' | 'extend_probation' | 'discontinue_services'
type Decision    = Decision90 | Decision180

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
  // Which milestone this panel decides for — defaults to the original 90-day flow
  period?:     90 | 180
  // 180-day only — decision-specific record fields
  confirmationDate?:  string | null
  extensionPeriod?:   string
  revisedReviewDate?: string | null
  focusAreas?:            string
  specificExpectations?:  string
  personalNote180?:       string
  exitDate?:          string | null
}

type DecisionCfg = {
  label:     string
  icon:      ReactNode
  selected:  string
  hover:     string
  badgeBg:   string
  badgeText: string
}

const DECISION_CONFIG_90: Record<Decision90, DecisionCfg> = {
  exceeds_expectations: {
    label: 'Exceeds Expectations', icon: '★',
    selected: 'border-purple-500 bg-purple-50 text-purple-700', hover: 'hover:border-purple-300',
    badgeBg: 'bg-purple-100', badgeText: 'text-purple-700',
  },
  continue_probation: {
    label: 'Continue Probation', icon: '✓',
    selected: 'border-green-500 bg-green-50 text-green-700', hover: 'hover:border-green-300',
    badgeBg: 'bg-green-100', badgeText: 'text-green-700',
  },
  discontinue_services: {
    label: 'Discontinue Services', icon: '✗',
    selected: 'border-red-500 bg-red-50 text-red-700', hover: 'hover:border-red-300',
    badgeBg: 'bg-red-100', badgeText: 'text-red-700',
  },
}

const DECISION_CONFIG_180: Record<Decision180, DecisionCfg> = {
  confirm_employment: {
    label: 'Confirmation of Employment', icon: '✓',
    selected: 'border-green-500 bg-green-50 text-green-700', hover: 'hover:border-green-300',
    badgeBg: 'bg-green-100', badgeText: 'text-green-700',
  },
  extend_probation: {
    label: 'Extension of Probation', icon: <IconHourglass className="w-3.5 h-3.5 inline -mt-0.5" />,
    selected: 'border-orange-500 bg-orange-50 text-orange-700', hover: 'hover:border-orange-300',
    badgeBg: 'bg-orange-100', badgeText: 'text-orange-700',
  },
  discontinue_services: {
    label: 'Discontinuation of Services', icon: '✗',
    selected: 'border-red-500 bg-red-50 text-red-700', hover: 'hover:border-red-300',
    badgeBg: 'bg-red-100', badgeText: 'text-red-700',
  },
}

export default function HRDecisionPanel({
  employeeId,
  evaluators,
  evaluations,
  hrDecision: initDecision,
  hrRemarks:  initRemarks,
  readOnly = false,
  period = 90,
  confirmationDate: initConfirmationDate,
  extensionPeriod: initExtensionPeriod,
  revisedReviewDate: initRevisedReviewDate,
  focusAreas: initFocusAreas,
  specificExpectations: initSpecificExpectations,
  personalNote180: initPersonalNote180,
  exitDate: initExitDate,
}: Props) {
  const DECISION_CONFIG = (period === 180 ? DECISION_CONFIG_180 : DECISION_CONFIG_90) as Record<string, DecisionCfg>

  const [decision,    setDecision]    = useState<string | null>(initDecision ?? null)
  const [remarks,     setRemarks]     = useState(initRemarks ?? '')
  const [confirmationDate,  setConfirmationDate]  = useState(initConfirmationDate?.slice(0, 10) ?? '')
  const [extensionPeriod,   setExtensionPeriod]   = useState(initExtensionPeriod ?? '')
  const [revisedReviewDate, setRevisedReviewDate] = useState(initRevisedReviewDate?.slice(0, 10) ?? '')
  const [focusAreas,           setFocusAreas]           = useState(initFocusAreas ?? '')
  const [specificExpectations, setSpecificExpectations] = useState(initSpecificExpectations ?? '')
  const [personalNote180,      setPersonalNote180]      = useState(initPersonalNote180 ?? '')
  const [lastWorkingDate,   setLastWorkingDate]   = useState(initExitDate?.slice(0, 10) ?? '')
  const [saving,      setSaving]      = useState(false)
  const [saved,       setSaved]       = useState(false)
  const [error,       setError]       = useState('')
  const [showConfirm, setShowConfirm] = useState(false)

  const submittedEmails = evaluations
    .filter(e => e.period === period && (e.status === 'submitted' || e.status === 'approved'))
    .map(e => e.evaluatorEmail.toLowerCase())

  const allEvaluatorsDone = evaluators.every(
    ev => submittedEmails.includes(ev.email.toLowerCase())
  )

  const stageLabel = period === 180 ? '6-month' : '90-day'
  const decisionKey  = period === 180 ? 'hrDecision180'       : 'hrDecision'
  const remarksKey   = period === 180 ? 'hrRemarks180'        : 'hrRemarks'
  const sendEmailKey = period === 180 ? 'sendDecisionEmail180' : 'sendDecisionEmail'

  const handleSaveClick = () => {
    if (!decision) { setError('Please select a decision first.'); return }
    if (period === 180 && decision === 'extend_probation' && (!extensionPeriod.trim() || !revisedReviewDate)) {
      setError('Please enter the extension period and revised review date.'); return
    }
    if (period === 180 && decision === 'extend_probation' && (!focusAreas.trim() || !specificExpectations.trim())) {
      setError('Please enter the focus areas and specific expectations for the extension.'); return
    }
    if (period === 180 && decision === 'discontinue_services' && !lastWorkingDate) {
      setError('Please enter the last working date.'); return
    }
    setError('')
    setShowConfirm(true)
  }

  const handleConfirm = async (sendEmail: boolean) => {
    setShowConfirm(false)
    setSaving(true)

    const extra: Record<string, unknown> = {}
    if (period === 180) {
      if (decision === 'confirm_employment') {
        extra.confirmationDate = confirmationDate || new Date().toISOString()
      } else if (decision === 'extend_probation') {
        extra.extensionPeriod        = extensionPeriod
        extra.revisedReviewDate      = revisedReviewDate
        extra.focusAreas             = focusAreas
        extra.specificExpectations   = specificExpectations
      } else if (decision === 'discontinue_services') {
        extra.exited   = true
        extra.exitDate = lastWorkingDate
        extra.personalNote180 = personalNote180
      }
    }

    const res = await fetch(`/api/employees/${employeeId}`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        [decisionKey]:  decision,
        [remarksKey]:   remarks,
        [sendEmailKey]: sendEmail,
        ...extra,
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
      ev => !submittedEmails.includes(ev.email.toLowerCase())
    )
    return (
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">HR Decision</h2>
        <p className="text-sm text-gray-400 mb-3">
          Available once all evaluators submit their {stageLabel} evaluation.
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
          All {stageLabel} evaluations are complete. Select a decision and add remarks.
        </p>

        {/* Decision buttons */}
        <div className="flex gap-3 mb-4">
          {(Object.entries(DECISION_CONFIG) as [string, DecisionCfg][]).map(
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

        {/* 180-day decision-specific fields */}
        {period === 180 && decision === 'confirm_employment' && (
          <div className="mb-4">
            <label className="text-xs text-gray-500 mb-1 block">Confirmation Date</label>
            <input
              type="date"
              value={confirmationDate}
              onChange={e => setConfirmationDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
        )}
        {period === 180 && decision === 'extend_probation' && (
          <div className="mb-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Extension Period</label>
                <input
                  type="text"
                  value={extensionPeriod}
                  onChange={e => setExtensionPeriod(e.target.value)}
                  placeholder="e.g. 3 months"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Revised Review Date</label>
                <input
                  type="date"
                  value={revisedReviewDate}
                  onChange={e => setRevisedReviewDate(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Focus Areas (where the standard hasn&apos;t been fully met)</label>
              <textarea
                value={focusAreas}
                onChange={e => setFocusAreas(e.target.value)}
                placeholder="e.g. quality of documentation and turnaround time"
                rows={2}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500 resize-none"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Specific Expectations (what we want to see during the extension)</label>
              <textarea
                value={specificExpectations}
                onChange={e => setSpecificExpectations(e.target.value)}
                placeholder="e.g. consistent accuracy in reports and timely escalation of issues"
                rows={2}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500 resize-none"
              />
            </div>
          </div>
        )}
        {period === 180 && decision === 'discontinue_services' && (
          <div className="mb-4 space-y-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Last Working Date</label>
              <input
                type="date"
                value={lastWorkingDate}
                onChange={e => setLastWorkingDate(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Personal Note (optional — added to the email before sending)</label>
              <textarea
                value={personalNote180}
                onChange={e => setPersonalNote180(e.target.value)}
                placeholder="Add any specific note for the employee here..."
                rows={2}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500 resize-none"
              />
            </div>
          </div>
        )}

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
              <IconMail className="w-6 h-6 text-blue-600" />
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
                className="flex-1 py-2.5 rounded-xl bg-accent text-white
                           font-semibold text-sm hover:bg-accent-hover transition cursor-pointer"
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
