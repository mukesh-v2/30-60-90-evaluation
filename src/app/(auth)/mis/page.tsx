'use client'
import { useState } from 'react'
import BrandLogo from '@/components/ui/BrandLogo'

export default function MISReportPage() {
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  const handleDownload = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/mis')
      if (!res.ok) { setError('Failed to generate report. Please try again.'); return }
      const blob = await res.blob()
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href     = url
      a.download = `eSTEP_MIS_Report_${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError('Unexpected error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-8 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">MIS Report</h1>
      <p className="text-sm text-gray-400 mb-8">
        Export the full probation evaluation data for all employees as a CSV file.
      </p>

      <div className="card space-y-5">
        <div>
          <h2 className="font-semibold text-gray-800 mb-1">Full Probation Summary</h2>
          <p className="text-sm text-gray-500 leading-relaxed">
            Includes all employee details, attendance, 30/60/90-day evaluation scores,
            evaluator and approver information (all approvers comma-separated), submission dates,
            HR decision, and exit status — one row per employee.
          </p>
        </div>

        <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 text-xs text-gray-500 space-y-1">
          <p className="font-semibold text-gray-700 mb-2">Columns included:</p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1">
            {[
              'Employee Code & Name',
              'Designation & Department',
              'Date of Joining & Experience',
              'Trainer, Buddy, Section Incharge',
              'Leaves (Month 1, 2, 3 + Total)',
              'Late Marks (Month 1, 2, 3 + Total)',
              '30/60/90-Day Eval Date & Evaluator',
              'Parameter-wise Ratings & Remarks per Period',
              'Submitted On per Period',
              'Eval Status per Period',
              'All Approvers (pipe-separated)',
              'Approval Dates & Comments',
              'HR Decision & Remarks',
              'Employee Feedback (90-Day)',
              'Probation Status & Exit Date',
            ].map(col => (
              <p key={col} className="flex items-center gap-1.5">
                <span style={{ color: '#60ae56' }}>✓</span> {col}
              </p>
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        <button
          onClick={handleDownload}
          disabled={loading}
          className="flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white transition disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ backgroundColor: '#2b57a5' }}
        >
          {loading ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Generating Report...
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v3a1 1 0 001 1h16a1 1 0 001-1v-3" />
              </svg>
              Download MIS Report (CSV)
            </>
          )}
        </button>
      </div>
    </div>
  )
}