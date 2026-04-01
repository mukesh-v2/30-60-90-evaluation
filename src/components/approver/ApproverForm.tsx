'use client'

import { useState } from 'react'
import Image from 'next/image'

interface Props {
  employeeId:    string
  approverEmail: string
  approverToken: string
  evaluationIds: string[]
}

export default function ApproverForm({
  employeeId,
  approverEmail,
  approverToken,
  evaluationIds,
}: Props) {
  const [comments, setComments] = useState('')
  const [saving,   setSaving]   = useState(false)
  const [done,     setDone]     = useState(false)
  const [error,    setError]    = useState('')

  const handleApprove = async () => {
    if (!comments.trim()) {
      setError('Please enter your comments before approving.')
      return
    }
    setSaving(true)
    setError('')

    try {
      const res = await fetch(`/api/approve/${approverToken}`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          approverEmail,
          approverComments: comments.trim(),
          evaluationIds,
        }),
      })

      if (!res.ok) {
        const d = await res.json()
        throw new Error(d.error || 'Approval failed')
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
        {/* Brand mark */}
        <div className="flex flex-col items-center mb-6">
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

        {/* Success icon */}
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4"
          style={{ backgroundColor: '#e8f5e6', border: '2px solid #60ae56' }}
        >
          <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="#60ae56" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h2 className="text-xl font-bold mb-2" style={{ color: '#2b57a5' }}>
          Evaluation Approved
        </h2>
        <p className="text-gray-500 text-sm max-w-sm mx-auto">
          Your comments have been saved and the evaluation has been marked as approved.
        </p>

        <p className="text-xs text-gray-300 mt-8">
          Envirocare Labs &mdash; Analysis and Beyond
        </p>
      </div>
    )
  }

  return (
    <div className="card">

      {/* Section header with accent bar */}
      <div className="flex items-start gap-3 mb-4">
        <div
          className="w-1 self-stretch rounded-full flex-shrink-0"
          style={{ backgroundColor: '#2b57a5' }}
        />
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Approver Comments
          </h2>
          <p className="text-sm text-gray-400 mt-0.5">
            Review the evaluations above and enter your comments before approving.
          </p>
        </div>
      </div>

      <textarea
        value={comments}
        onChange={e => setComments(e.target.value)}
        placeholder="Enter your comments, observations, or feedback on this evaluation..."
        rows={5}
        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm
          outline-none resize-none mb-4 transition"
        style={{
          outlineColor: '#2b57a5',
        }}
        onFocus={e => (e.target.style.borderColor = '#2b57a5')}
        onBlur={e  => (e.target.style.borderColor = '#e5e7eb')}
      />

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
            <svg
              className="w-4 h-4 animate-spin flex-shrink-0"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12" cy="12" r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z"
              />
            </svg>
            Saving...
          </>
        ) : (
          <>
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            Approve Evaluation
          </>
        )}
      </button>
    </div>
  )
}