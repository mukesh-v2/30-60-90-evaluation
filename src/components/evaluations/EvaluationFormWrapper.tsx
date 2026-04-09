'use client'
import { useState, useEffect } from 'react'
import Image from 'next/image'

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

const RATINGS_30_60: { value: Rating30_60; label: string; color: string }[] = [
  { value: 'below_average',       label: 'Below Average (Score = 1)',       color: 'red'    },
  { value: 'needs_improvement',   label: 'Needs Improvement (Score = 2)',   color: 'orange' },
  { value: 'meets_expectation',   label: 'Meets Expectation (Score = 3)',   color: 'blue'   },
  { value: 'exceeds_expectation', label: 'Exceeds Expectation (Score = 4)', color: 'green'  },
]

const RATINGS_90: { value: Rating90; label: string; color: string }[] = [
  { value: 'BA', label: 'Below Average (Score = 1)',        color: 'red'    },
  { value: 'BE', label: 'Below Expectation (Score = 2)',    color: 'orange' },
  { value: 'ME', label: 'Meets Expectation (Score = 3)',    color: 'blue'   },
  { value: 'EE', label: 'Exceeds Expectation (Score = 4)', color: 'green'  },
]

function fmt(d: string | Date): string {
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

const ratingBg: Record<string, string> = {
  red:    'bg-red-600    border-red-600    text-white',
  orange: 'bg-orange-500 border-orange-500 text-white',
  blue:   'bg-blue-600   border-blue-600   text-white',
  green:  'bg-green-600  border-green-600  text-white',
}

const ratingOutline: Record<string, string> = {
  red:    'border-red-200    text-red-500    hover:bg-red-50',
  orange: 'border-orange-200 text-orange-500 hover:bg-orange-50',
  blue:   'border-blue-200   text-blue-500   hover:bg-blue-50',
  green:  'border-green-200  text-green-500  hover:bg-green-50',
}

// Brand colors per period
const PERIOD_STYLE: Record<number, { bg: string; label: string }> = {
  30: { bg: '#2b57a5', label: 'One Month'   },
  60: { bg: '#1e3f7a', label: 'Second Month' },
  90: { bg: '#60ae56', label: 'Third Month'  },
}

export default function EvaluationFormWrapper({ token }: { token: string }) {
  const [loading,    setLoading]    = useState(true)
  const [employee,   setEmployee]   = useState<Employee | null>(null)
  const [period,     setPeriod]     = useState<30 | 60 | 90>(30)
  const [error,      setError]      = useState('')
  const [submitted,  setSubmitted]  = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [scores,     setScores]     = useState<Record<string, { rating: string; remark: string }>>({})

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
      : period === 60 ? PERIOD_60_PARAMS : PERIOD_30_PARAMS

    const missing = params.filter(p => !scores[p]?.rating)
    if (missing.length > 0) { setError('Please rate all parameters before submitting.'); return }

    setSubmitting(true); setError('')

    const scorePayload: ParameterScore[] = params.map(p => ({
      parameter: p,
      rating:    scores[p]?.rating ?? '',
      remark:    scores[p]?.remark ?? '',
    }))

    const res = await fetch(`/api/evaluations/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scores: scorePayload }),
    })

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
          width={150}
          height={150}
          className="rounded-full object-contain mb-3"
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
          width={175}
          height={175}
          className="rounded-full object-contain"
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

      {/* ── 30/60-Day Table ── */}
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
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="text-left px-5 py-3 font-semibold text-gray-600 w-48">Parameters</th>
                    {ratings.map(r => (
                      <th key={r.value} className="text-center px-4 py-3 font-semibold text-gray-600">
                        {r.label}
                      </th>
                    ))}
                    <th className="text-left px-4 py-3 font-semibold text-gray-600">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {params.map((param, i) => (
                    <tr key={param} className={`border-b border-gray-50 ${i % 2 !== 0 ? 'bg-gray-50/50' : ''}`}>
                      <td className="px-5 py-4 font-medium text-gray-800 leading-snug">{param}</td>
                      {ratings.map(r => {
                        const selected = scores[param]?.rating === r.value
                        return (
                          <td key={r.value} className="px-4 py-4 text-center">
                            <button
                              type="button"
                              onClick={() => setRating(param, r.value)}
                              className={`w-9 h-9 rounded-full border-2 font-bold text-xs transition-all ${
                                selected ? ratingBg[r.color] : ratingOutline[r.color]
                              }`}
                              title={r.label}
                            >
                              {selected ? (
                                <svg className="w-4 h-4 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                </svg>
                              ) : ''}
                            </button>
                          </td>
                        )
                      })}
                      <td className="px-4 py-4">
                        <input
                          type="text"
                          placeholder="Add remark..."
                          value={scores[param]?.remark ?? ''}
                          onChange={e => setRemark(param, e.target.value)}
                          className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2"
                          style={{ '--tw-ring-color': '#2b57a5' } as React.CSSProperties}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap gap-4 px-5 py-3 border-t border-gray-100 bg-gray-50">
              {ratings.map(r => (
                <span key={r.value} className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span className={`w-3 h-3 rounded-full ${
                    r.color === 'red' ? 'bg-red-500' :
                    r.color === 'orange' ? 'bg-orange-500' :
                    r.color === 'blue' ? 'bg-blue-600' : 'bg-green-600'
                  }`} />
                  {r.label}
                </span>
              ))}
            </div>
          </div>
        )
      })()}

      {/* ── 90-Day Table ── */}
      {period === 90 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="text-white px-6 py-3" style={{ backgroundColor: headerBg }}>
            <p className="font-semibold text-sm">
              Third Month Evaluation &nbsp;|&nbsp; Date: {fmt(new Date())}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left px-5 py-3 font-semibold text-gray-600 w-44">Parameter</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-600 w-56">What is Evaluated</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-600 w-56">Purpose</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-600 w-64">
                    Rating
                    <div className="font-normal text-xs text-gray-400 mt-0.5">BA &middot; BE &middot; ME &middot; EE</div>
                  </th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-600">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {PERIOD_90_PARAMS.map((row, i) => (
                  <tr key={row.parameter} className={`border-b border-gray-50 ${i % 2 !== 0 ? 'bg-gray-50/50' : ''}`}>
                    <td className="px-5 py-4 font-semibold text-gray-800 leading-snug">{row.parameter}</td>
                    <td className="px-4 py-4 text-gray-600 text-xs leading-relaxed">{row.whatEvaluated}</td>
                    <td className="px-4 py-4 text-gray-600 text-xs leading-relaxed">{row.purpose}</td>
                    <td className="px-4 py-4">
                      <div className="flex gap-2 justify-center flex-wrap">
                        {RATINGS_90.map(r => {
                          const selected = scores[row.parameter]?.rating === r.value
                          return (
                            <button
                              key={r.value}
                              type="button"
                              onClick={() => setRating(row.parameter, r.value)}
                              className={`px-3 py-1.5 rounded-lg border-2 text-xs font-bold transition-all ${
                                selected ? ratingBg[r.color] : ratingOutline[r.color]
                              }`}
                            >
                              {r.value}
                            </button>
                          )
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <input
                        type="text"
                        placeholder="Add remark..."
                        value={scores[row.parameter]?.remark ?? ''}
                        onChange={e => setRemark(row.parameter, e.target.value)}
                        className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-4 px-5 py-3 border-t border-gray-100 bg-gray-50">
            {RATINGS_90.map(r => (
              <span key={r.value} className="flex items-center gap-1.5 text-xs text-gray-500">
                <span className={`w-3 h-3 rounded-full ${
                  r.color === 'red' ? 'bg-red-500' :
                  r.color === 'orange' ? 'bg-orange-500' :
                  r.color === 'blue' ? 'bg-blue-600' : 'bg-green-600'
                }`} />
                <strong>{r.value}</strong> &mdash; {r.label}
              </span>
            ))}
          </div>
        </div>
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