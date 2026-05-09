'use client'
import { useState } from 'react'
import Image from 'next/image'
import { EVALUATION_CRITERIA, SCORE_LABELS } from '@/lib/utils/constants'
import { formatDate } from '@/lib/utils/dateUtils'

interface Props {
  token: string
  evaluation: any
  employee: any
}

export default function EvaluationForm({ token, evaluation, employee }: Props) {
  const [scores, setScores] = useState<Record<string, number>>(
    Object.fromEntries(EVALUATION_CRITERIA.map(c => [c.key, 3]))
  )
  const [strengths, setStrengths]       = useState('')
  const [areasForImprovement, setAreas] = useState('')
  const [remarks, setRemarks]           = useState('')
  const [recommend, setRecommend]       = useState<boolean | null>(null)
  const [loading, setLoading]           = useState(false)
  const [submitted, setSubmitted]       = useState(false)
  const [error, setError]               = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (evaluation.period === 90 && recommend === null) {
  setError('Please select a confirmation recommendation.')
  return
}
if (!remarks.trim()) {
  setError('General Remarks is required.')
  return
}
    setLoading(true)
    setError('')

    const res = await fetch(`/api/evaluations/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scores, strengths, areasForImprovement, remarks, recommendForContinuation: recommend }),
    })

    if (res.ok) {
      setSubmitted(true)
    } else {
      const d = await res.json()
      setError(d.error || 'Submission failed. Please try again.')
    }
    setLoading(false)
  }

  if (submitted) {
    return (
      <div className="card text-center py-12">
        <div className="flex flex-col items-center mb-5">
          <Image
            src="/envirocare-logo.png"
            alt="Envirocare Labs"
            width={150}
            height={150}  
            className="rounded-full object-contain mb-3"
          />
          <p className="text-xl font-bold">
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
        <h2 className="text-xl font-bold text-gray-900">Evaluation Submitted</h2>
        <p className="text-gray-400 mt-2 text-sm">
          Thank you for completing the {evaluation.period}-day evaluation for {employee.name}.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">

      {/* Brand Header */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 px-6 py-5 flex items-center gap-4">
        <Image
          src="/envirocare-logo.png"
          alt="Envirocare Labs"
          width={150}
          height={150}  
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

      {/* Employee Info */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-3">
          {evaluation.period}-Day Performance Evaluation
        </h2>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div><span className="text-gray-400">Employee:</span> <strong>{employee.name}</strong></div>
          <div><span className="text-gray-400">Code:</span> <strong>{employee.employeeCode}</strong></div>
          <div><span className="text-gray-400">Department:</span> <strong>{employee.department}</strong></div>
          <div><span className="text-gray-400">Joined:</span> <strong>{formatDate(employee.joiningDate)}</strong></div>
          <div><span className="text-gray-400">Trainer:</span> <strong>{employee.trainerName}</strong></div>
          <div><span className="text-gray-400">Leaves Availed:</span> <strong>{employee.leavesAvailed}</strong></div>
          <div><span className="text-gray-400">Late Marks:</span> <strong>{employee.lateMarks}</strong></div>
        </div>
      </div>

      {/* Scores */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">
          Performance Scores{' '}
          <span className="text-xs font-normal text-gray-400">(1 = Poor to 5 = Excellent)</span>
        </h2>
        <div className="space-y-5">
          {EVALUATION_CRITERIA.map(c => (
            <div key={c.key}>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-gray-700">{c.label}</label>
                <span className="text-sm font-semibold" style={{ color: '#2b57a5' }}>
                  {scores[c.key]} &ndash; {SCORE_LABELS[scores[c.key]]}
                </span>
              </div>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map(n => (
                  <button
                    key={n} type="button"
                    onClick={() => setScores(p => ({ ...p, [c.key]: n }))}
                    className="flex-1 py-2 rounded-lg border text-sm font-medium transition"
                    style={
                      scores[c.key] === n
                        ? { backgroundColor: '#2b57a5', color: '#fff', borderColor: '#2b57a5' }
                        : { backgroundColor: '#fff', color: '#6b7280', borderColor: '#e5e7eb' }
                    }
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Qualitative Feedback */}
      <div className="card space-y-4">
        <h2 className="font-semibold text-gray-900">Qualitative Feedback</h2>
        <div>
          <label className="form-label">Key Strengths</label>
          <textarea rows={3} className="form-input resize-none" value={strengths}
            onChange={e => setStrengths(e.target.value)} placeholder="Describe the employee's key strengths..." />
        </div>
        <div>
          <label className="form-label">Areas for Improvement</label>
          <textarea rows={3} className="form-input resize-none" value={areasForImprovement}
            onChange={e => setAreas(e.target.value)} placeholder="Describe areas that need improvement..." />
        </div>
        <div>
          <label className="form-label">General Remarks <span className="text-red-500">*</span></label>
          <textarea rows={3} className="form-input resize-none" value={remarks}
            onChange={e => setRemarks(e.target.value)} placeholder="Any other remarks..." />
        </div>
      </div>

      {/* 90-Day Recommendation */}
      {evaluation.period === 90 && (
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">Confirmation Recommendation *</h2>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setRecommend(true)}
              className="flex-1 py-3 rounded-lg border-2 font-medium transition text-sm"
              style={recommend === true
                ? { borderColor: '#60ae56', backgroundColor: '#e8f5e6', color: '#2d7a24' }
                : { borderColor: '#e5e7eb', color: '#6b7280' }}
            >
              Recommend for Confirmation
            </button>
            <button
              type="button"
              onClick={() => setRecommend(false)}
              className="flex-1 py-3 rounded-lg border-2 font-medium transition text-sm"
              style={recommend === false
                ? { borderColor: '#ef4444', backgroundColor: '#fef2f2', color: '#dc2626' }
                : { borderColor: '#e5e7eb', color: '#6b7280' }}
            >
              Do Not Recommend
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 text-base text-white font-semibold rounded-lg transition disabled:opacity-50"
        style={{ backgroundColor: '#2b57a5' }}
      >
        {loading ? 'Submitting...' : 'Submit Evaluation'}
      </button>

      <p className="text-center text-xs text-gray-300 pb-4">
        Envirocare Labs &mdash; Analysis and Beyond
      </p>
    </form>
  )
}