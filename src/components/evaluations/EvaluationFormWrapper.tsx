'use client'
import { useState, useEffect } from 'react'
import Image from 'next/image'
import { PERIOD_180_PARAMS } from '@/lib/utils/period180Params'
import { GUARDRAIL_180_FIELDS, GUARDRAIL_180_EVIDENCE_NOTE, type GuardrailKey180 } from '@/lib/utils/guardrail180'
import PlatformIntroBanner from '@/components/shared/PlatformIntroBanner'
import RatingScale, { RatingLegend } from '@/components/evaluations/RatingScale'

type Rating30_60 = 'below_average' | 'needs_improvement' | 'meets_expectation' | 'exceeds_expectation'
type Rating90    = 'BA' | 'ME' | 'BE' | 'EE'

interface ParameterScore {
  parameter: string
  rating:    string
  remark:    string
}

interface Employee {
  name: string; employeeCode: string; department: string
  designation?: string; sectionIncharge?: string
  experience?: string; buddy?: string
  trainerName: string; joiningDate: string
}

const PERIOD_30_PARAMS = [
  'Role Understanding & Expectation Clarity',
  'Process & SOP Alignment',
  'Work Discipline & Compliance',
]

const PERIOD_60_PARAMS = [
  'Independent Task Execution',
  'Quality & Timeliness of Output',
  'Cross-functional Coordination',
]

const PERIOD_90_PARAMS: { parameter: string; whatEvaluated: string; purpose: string }[] = [
  {
    parameter:    'Delivery at Role Level',
    whatEvaluated:'Output compared to role expectations and experience level',
    purpose:      'Confirms whether the candidate is delivering what was hired for',
  },
  {
    parameter:    'Ownership & Accountability',
    whatEvaluated:'Responsibility for tasks, follow-through, dependability',
    purpose:      'Determines maturity and reliability in role execution',
  },
  {
    parameter:    'Quality & Process Discipline',
    whatEvaluated:'Accuracy, SOP adherence, rework, compliance',
    purpose:      'Ensures output meets lab quality and regulatory standards',
  },
  {
    parameter:    'Problem Handling & Initiative',
    whatEvaluated:'Ability to resolve issues and take corrective action',
    purpose:      'Assesses value addition beyond routine execution',
  },
]

const RATINGS_30_60: { value: Rating30_60; label: string; color: string; score: number }[] = [
  { value: 'below_average',       label: 'Below Average',       color: 'red',    score: 1 },
  { value: 'needs_improvement',   label: 'Needs Improvement',   color: 'orange', score: 2 },
  { value: 'meets_expectation',   label: 'Meets Expectation',   color: 'blue',   score: 3 },
  { value: 'exceeds_expectation', label: 'Exceeds Expectation', color: 'green',  score: 4 },
]

const RATINGS_90: { value: Rating90; label: string; color: string; score: number }[] = [
  { value: 'BA', label: 'Below Average',       color: 'red',    score: 1 },
  { value: 'BE', label: 'Below Expectation',   color: 'orange', score: 2 },
  { value: 'ME', label: 'Meets Expectation',   color: 'blue',   score: 3 },
  { value: 'EE', label: 'Exceeds Expectation', color: 'green',  score: 4 },
]

interface GuardrailItemState {
  status: 'tick' | 'cross' | ''
  justification: string
}

type Guardrail180 = Record<GuardrailKey180, GuardrailItemState>

const emptyGuardrail180 = (): Guardrail180 => ({
  integrity:        { status: '', justification: '' },
  safety:           { status: '', justification: '' },
  compliance:       { status: '', justification: '' },
  workplaceConduct: { status: '', justification: '' },
})

function fmt(d: string | Date): string {
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

// Brand colors per period
const PERIOD_STYLE: Record<number, { bg: string; label: string }> = {
  30:  { bg: '#2b57a5', label: 'One Month'    },
  60:  { bg: '#1e3f7a', label: 'Second Month' },
  90:  { bg: '#60ae56', label: 'Third Month'  },
  180: { bg: '#0f766e', label: 'Six Month'    },
}

export default function EvaluationFormWrapper({ token }: { token: string }) {
  const [loading,    setLoading]    = useState(true)
  const [employee,   setEmployee]   = useState<Employee | null>(null)
  const [period,     setPeriod]     = useState<30 | 60 | 90 | 180>(30)
  const [error,      setError]      = useState('')
  const [submitted,  setSubmitted]  = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [scores,     setScores]     = useState<Record<string, { rating: string; remark: string }>>({})

  // 180-day only
  const [guardrail180, setGuardrail180] = useState<Guardrail180>(emptyGuardrail180())
  const setGuardrailStatus = (key: GuardrailKey180, status: 'tick' | 'cross') =>
    setGuardrail180(p => ({ ...p, [key]: { status, justification: status === 'tick' ? '' : p[key].justification } }))
  const setGuardrailJustification = (key: GuardrailKey180, justification: string) =>
    setGuardrail180(p => ({ ...p, [key]: { ...p[key], justification } }))
  const [developmentNotes180, setDevelopmentNotes180] = useState({
    keyStrengths: '', developmentAreas: '', supportTraining: '',
  })
  const [writtenTestScore,    setWrittenTestScore]    = useState('')
  const [writtenTestMaxScore, setWrittenTestMaxScore] = useState('')
  const [writtenTestFile,     setWrittenTestFile]     = useState<File | null>(null)
  const [writtenTestFileError, setWrittenTestFileError] = useState('')

  const writtenTestPercentage = (() => {
    const score = Number(writtenTestScore)
    const max   = Number(writtenTestMaxScore)
    if (!writtenTestScore || !writtenTestMaxScore || max <= 0) return null
    return (score / max) * 100
  })()

  useEffect(() => {
    fetch(`/api/evaluations/${token}`)
      .then(r => r.json())
      .then(data => {
        if (data.error)            { setError(data.error); return }
        if (data.alreadySubmitted) { setSubmitted(true);   return }
        setEmployee(data.employee)
        setPeriod(data.evaluation.period)
      })
      .catch(() => setError('Failed to load evaluation'))
      .finally(() => setLoading(false))
  }, [token])

  const setRating = (param: string, rating: string) =>
    setScores(p => ({ ...p, [param]: { ...p[param], rating, remark: p[param]?.remark ?? '' } }))

  const setRemark = (param: string, remark: string) =>
    setScores(p => ({ ...p, [param]: { ...p[param], remark, rating: p[param]?.rating ?? '' } }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const params = period === 90
      ? PERIOD_90_PARAMS.map(p => p.parameter)
      : period === 180 ? PERIOD_180_PARAMS.map(p => p.parameter)
      : period === 60 ? PERIOD_60_PARAMS : PERIOD_30_PARAMS

    const missing = params.filter(p => !scores[p]?.rating)
    if (missing.length > 0) { setError('Please rate all parameters before submitting.'); return }

    const missingRemarks = params.filter(p => !scores[p]?.remark?.trim())
    if (missingRemarks.length > 0) { setError('Please add remarks for all parameters before submitting.'); return }

    if (period === 180 && writtenTestScore && (!writtenTestMaxScore || Number(writtenTestMaxScore) <= 0)) {
      setError('Please enter the maximum score for the written test.'); return
    }

    if (period === 180) {
      const unmarked = GUARDRAIL_180_FIELDS.filter(f => !guardrail180[f.key].status)
      if (unmarked.length > 0) {
        setError('Please mark every guardrail parameter with a tick or a cross before submitting.'); return
      }
      const missingJustification = GUARDRAIL_180_FIELDS.filter(
        f => guardrail180[f.key].status === 'cross' && !guardrail180[f.key].justification.trim()
      )
      if (missingJustification.length > 0) {
        setError('Please add a written justification for every guardrail parameter marked with a cross.'); return
      }
    }

    setSubmitting(true); setError('')

    const scorePayload: ParameterScore[] = params.map(p => ({
      parameter: p,
      rating:    scores[p]?.rating ?? '',
      remark:    scores[p]?.remark ?? '',
    }))

    let res: Response
    if (period === 180) {
      const formData = new FormData()
      formData.append('scores', JSON.stringify(scorePayload))
      formData.append('guardrail180', JSON.stringify(guardrail180))
      formData.append('developmentNotes180', JSON.stringify(developmentNotes180))
      if (writtenTestScore)    formData.append('writtenTestScore', writtenTestScore)
      if (writtenTestMaxScore) formData.append('writtenTestMaxScore', writtenTestMaxScore)
      if (writtenTestFile)     formData.append('writtenTestFile', writtenTestFile)

      res = await fetch(`/api/evaluations/${token}`, { method: 'POST', body: formData })
    } else {
      res = await fetch(`/api/evaluations/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scores: scorePayload }),
      })
    }

    if (res.ok) setSubmitted(true)
    else { const d = await res.json(); setError(d.error || 'Submission failed') }
    setSubmitting(false)
  }

  // ── States ──────────────────────────────────────────────────────

  if (loading) return (
    <div className="card text-center py-16 text-gray-400">
      <div
        className="animate-spin w-8 h-8 border-4 border-t-transparent rounded-full mx-auto mb-3"
        style={{ borderColor: '#2b57a5', borderTopColor: 'transparent' }}
      />
      <p className="text-sm">Loading evaluation...</p>
    </div>
  )

  if (error && !employee) return (
    <div className="card text-center py-16">
      <div className="w-14 h-14 rounded-full bg-red-50 border-2 border-red-200 flex items-center justify-center mx-auto mb-4">
        <span className="text-red-500 text-xl font-bold">!</span>
      </div>
      <h2 className="font-bold text-gray-900 text-lg">Invalid or Expired Link</h2>
      <p className="text-gray-400 text-sm mt-1">{error}</p>
    </div>
  )

  if (submitted) return (
    <div className="card text-center py-16">
      {/* Brand header on success */}
      <div className="flex flex-col items-center mb-6">
        <Image
          src="/envirocare-logo.png"
          alt="Envirocare Labs"
          width={203}
          height={56}
          className="object-contain mb-3"
        />
        <p className="text-2xl font-bold">
          <span style={{ color: '#60ae56' }}>e</span>
          <span style={{ color: '#2b57a5' }}>STEP</span>
        </p>
      </div>
      <div
        className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4"
        style={{ backgroundColor: '#e8f5e6', border: '2px solid #60ae56' }}
      >
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="#60ae56" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h2 className="font-bold text-gray-900 text-lg">Evaluation Submitted</h2>
      <p className="text-gray-400 text-sm mt-1">Thank you. Your response has been recorded.</p>
    </div>
  )

  if (!employee) return null

  const { bg: headerBg, label: periodTitle } = PERIOD_STYLE[period]

  const infoRows = [
    { label: 'Employee Name',    value: employee.name },
    { label: 'Employee Code',    value: employee.employeeCode },
    { label: 'Designation',      value: employee.designation     || '—' },
    { label: 'Department',       value: employee.department },
    { label: 'Section Incharge', value: employee.sectionIncharge || '—' },
    { label: 'Date of Joining',  value: fmt(employee.joiningDate) },
    { label: 'Trainer',          value: employee.trainerName },
    { label: 'Buddy',            value: employee.buddy           || '—' },
    { label: 'Experience',       value: employee.experience      || '—' },
  ]

  return (
    <form onSubmit={handleSubmit} className="space-y-6">

      {/* ── Brand Header ── */}
      <div className="bg-gradient-to-br from-[#eef3fc] to-[#e8f5e6] rounded-2xl shadow-sm border border-gray-100 px-6 py-5 flex items-center gap-4">
        <Image
          src="/envirocare-logo.png"
          alt="Envirocare Labs"
          width={217}
          height={60}
          className="object-contain"
          priority
        />
        <div>
          <p className="text-xl font-bold leading-tight">
            <span style={{ color: '#60ae56' }}>e</span>
            <span style={{ color: '#2b57a5' }}>STEP</span>
          </p>
          <p className="text-xs text-gray-400">Structured Tracking &amp; Evaluation Platform</p>
        </div>
      </div>

      <PlatformIntroBanner />

      {/* ── Period Header ── */}
      <div className="text-white rounded-2xl px-6 py-5" style={{ backgroundColor: headerBg }}>
        <p className="text-sm font-medium opacity-80">{periodTitle} Evaluation</p>
        <h1 className="text-2xl font-bold mt-0.5">{employee.name}</h1>
        <p className="text-sm opacity-70 mt-1">{employee.employeeCode} &middot; {employee.department}</p>
      </div>

      {/* ── Employee Info ── */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Employee Information</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6">
          {infoRows.map(({ label, value }) => (
            <div key={label}>
              <p className="text-xs text-gray-400 mb-0.5">{label}</p>
              <p className="text-sm font-semibold text-gray-900">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── 30/60-Day Parameters ── */}
      {(period === 30 || period === 60) && (() => {
        const params  = period === 30 ? PERIOD_30_PARAMS : PERIOD_60_PARAMS
        const ratings = RATINGS_30_60
        return (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="text-white px-6 py-3" style={{ backgroundColor: headerBg }}>
              <p className="font-semibold text-sm">
                {periodTitle} Evaluation &nbsp;|&nbsp; Date: {fmt(new Date())}
              </p>
            </div>
            <div className="divide-y divide-gray-100">
              {params.map(param => (
                <div key={param} className="p-5">
                  <p className="font-semibold text-gray-800 mb-3">{param}</p>
                  <div className="mb-3">
                    <RatingScale
                      options={ratings}
                      value={scores[param]?.rating ?? ''}
                      onChange={v => setRating(param, v)}
                    />
                  </div>
                  <textarea
                    placeholder="Add remark... (required)"
                    value={scores[param]?.remark ?? ''}
                    onChange={e => setRemark(param, e.target.value)}
                    rows={2}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 resize-none"
                    style={{ '--tw-ring-color': '#2b57a5' } as React.CSSProperties}
                  />
                </div>
              ))}
            </div>
            <RatingLegend options={ratings} />
          </div>
        )
      })()}

      {/* ── 90-Day Parameters ── */}
      {period === 90 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="text-white px-6 py-3" style={{ backgroundColor: headerBg }}>
            <p className="font-semibold text-sm">
              {periodTitle} Evaluation &nbsp;|&nbsp; Date: {fmt(new Date())}
            </p>
          </div>
          <div className="divide-y divide-gray-100">
            {PERIOD_90_PARAMS.map(row => (
              <div key={row.parameter} className="p-5">
                <p className="font-semibold text-gray-800">{row.parameter}</p>
                <p className="text-xs text-gray-500 mt-0.5"><span className="font-medium">What is evaluated:</span> {row.whatEvaluated}</p>
                <p className="text-xs text-gray-500 mb-3"><span className="font-medium">Purpose:</span> {row.purpose}</p>
                <div className="mb-3">
                  <RatingScale
                    options={RATINGS_90}
                    value={scores[row.parameter]?.rating ?? ''}
                    onChange={v => setRating(row.parameter, v)}
                  />
                </div>
                <textarea
                  placeholder="Add remark... (required)"
                  value={scores[row.parameter]?.remark ?? ''}
                  onChange={e => setRemark(row.parameter, e.target.value)}
                  rows={2}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500 resize-none"
                />
              </div>
            ))}
          </div>
          <RatingLegend options={RATINGS_90} />
        </div>
      )}

      {/* ── 180-Day (6-Month) Parameters ── */}
      {period === 180 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="text-white px-6 py-3" style={{ backgroundColor: headerBg }}>
            <p className="font-semibold text-sm">
              {periodTitle} Evaluation &nbsp;|&nbsp; Date: {fmt(new Date())}
            </p>
          </div>
          <div className="divide-y divide-gray-100">
            {PERIOD_180_PARAMS.map(row => (
              <div key={row.parameter} className="p-5">
                <p className="font-semibold text-gray-800">{row.parameter}</p>
                <p className="text-xs text-gray-500 mt-0.5 mb-3 leading-relaxed">{row.meaning}</p>
                <div className="mb-3">
                  <RatingScale
                    options={RATINGS_30_60}
                    value={scores[row.parameter]?.rating ?? ''}
                    onChange={v => setRating(row.parameter, v)}
                  />
                </div>
                <textarea
                  placeholder="Add remark... (required)"
                  value={scores[row.parameter]?.remark ?? ''}
                  onChange={e => setRemark(row.parameter, e.target.value)}
                  rows={2}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 resize-none"
                />
              </div>
            ))}
          </div>
          <RatingLegend options={RATINGS_30_60} />
        </div>
      )}

      {period === 180 && (
        <>
            {/* ── Written Test ── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h2 className="font-semibold text-gray-900 mb-4">Written Test</h2>

              <div className="mb-4">
                <label className="text-xs text-gray-500 mb-1 block">Upload Written Test (PDF only)</label>
                <label
                  htmlFor="written-test-file"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white cursor-pointer transition hover:opacity-90"
                  style={{ backgroundColor: '#0f766e' }}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0L8 8m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
                  </svg>
                  {writtenTestFile ? 'Change File' : 'Attach File'}
                </label>
                <input
                  id="written-test-file"
                  type="file"
                  accept="application/pdf"
                  onChange={e => {
                    const file = e.target.files?.[0] ?? null
                    if (file && file.type !== 'application/pdf') {
                      setWrittenTestFileError('Only PDF files are allowed.')
                      setWrittenTestFile(null)
                      e.target.value = ''
                      return
                    }
                    setWrittenTestFileError('')
                    setWrittenTestFile(file)
                  }}
                  className="hidden"
                />
                {writtenTestFile && (
                  <p className="text-xs text-gray-500 mt-2 truncate">📎 {writtenTestFile.name}</p>
                )}
                {writtenTestFileError && (
                  <p className="text-xs text-red-600 mt-2">{writtenTestFileError}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Score Obtained</label>
                  <input
                    type="number"
                    min="0"
                    value={writtenTestScore}
                    onChange={e => setWrittenTestScore(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="e.g. 18"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Maximum Score</label>
                  <input
                    type="number"
                    min="0"
                    value={writtenTestMaxScore}
                    onChange={e => setWrittenTestMaxScore(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="e.g. 25"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Percentage Score</label>
                  <div className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-700 font-semibold">
                    {writtenTestPercentage !== null ? `${writtenTestPercentage.toFixed(2)}%` : '—'}
                  </div>
                </div>
              </div>
            </div>

            {/* ── Guardrail Check ── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h2 className="font-semibold text-gray-900 mb-1">Guardrail Check</h2>
              <p className="text-xs text-gray-500 mb-4 leading-relaxed italic">{GUARDRAIL_180_EVIDENCE_NOTE}</p>
              <div className="divide-y divide-gray-100">
                {GUARDRAIL_180_FIELDS.map(({ key, label, meaning }) => {
                  const item = guardrail180[key]
                  return (
                    <div key={key} className="py-4 first:pt-0 last:pb-0">
                      <p className="font-medium text-gray-800 text-sm">{label}</p>
                      <p className="text-xs text-gray-500 mt-0.5 mb-3">{meaning}</p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setGuardrailStatus(key, 'tick')}
                          className={`w-10 h-10 rounded-lg border-2 flex items-center justify-center text-lg font-bold transition-all ${
                            item.status === 'tick'
                              ? 'bg-green-600 border-green-600 text-white'
                              : 'border-green-200 text-green-500 hover:bg-green-50'
                          }`}
                          title="Tick — meets this guardrail"
                        >
                          ✓
                        </button>
                        <button
                          type="button"
                          onClick={() => setGuardrailStatus(key, 'cross')}
                          className={`w-10 h-10 rounded-lg border-2 flex items-center justify-center text-lg font-bold transition-all ${
                            item.status === 'cross'
                              ? 'bg-red-600 border-red-600 text-white'
                              : 'border-red-200 text-red-500 hover:bg-red-50'
                          }`}
                          title="Cross — fails this guardrail"
                        >
                          ✗
                        </button>
                      </div>
                      {item.status === 'cross' && (
                        <textarea
                          value={item.justification}
                          onChange={e => setGuardrailJustification(key, e.target.value)}
                          placeholder="Written justification... (required)"
                          rows={2}
                          className="w-full mt-3 border border-red-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-400 resize-none"
                        />
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* ── Growth and Support ── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
              <h2 className="font-semibold text-gray-900">Growth and Support</h2>
              {[
                { key: 'keyStrengths' as const,     label: 'Key strengths' },
                { key: 'developmentAreas' as const, label: 'Development areas' },
                { key: 'supportTraining' as const,  label: 'Support / training' },
              ].map(({ key, label }) => (
                <div key={key}>
                  <label className="text-xs text-gray-500 mb-1 block">{label}</label>
                  <textarea
                    value={developmentNotes180[key]}
                    onChange={e => setDevelopmentNotes180(p => ({ ...p, [key]: e.target.value }))}
                    rows={2}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                  />
                </div>
              ))}
            </div>
        </>
      )}

      {/* ── Error ── */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* ── Submit ── */}
      <button
        type="submit"
        disabled={submitting}
        className="w-full py-4 text-white font-bold rounded-2xl transition disabled:opacity-50 disabled:cursor-not-allowed text-base shadow-lg"
        style={{ backgroundColor: headerBg }}
      >
        {submitting ? 'Submitting...' : `Submit ${period}-Day Evaluation`}
      </button>

      {/* ── Footer ── */}
      <p className="text-center text-xs text-gray-300 pb-4">
        Envirocare Labs &mdash; Analysis and Beyond
      </p>

    </form>
  )
}