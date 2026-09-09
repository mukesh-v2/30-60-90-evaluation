'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface RowResult {
  row:          number
  employeeCode: string
  success:      boolean
  error?:       string
}

export default function BulkUploadForm() {
  const router = useRouter()
  const [file, setFile]       = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError]     = useState('')
  const [summary, setSummary] = useState<{ created: number; failed: number; results: RowResult[] } | null>(null)

  const handleUpload = async () => {
    if (!file) return
    setUploading(true)
    setError('')
    setSummary(null)

    const formData = new FormData()
    formData.append('file', file)

    const res  = await fetch('/api/employees/bulk', { method: 'POST', body: formData })
    const data = await res.json()

    if (!res.ok) {
      setError(data.error || 'Upload failed')
    } else {
      setSummary(data)
    }
    setUploading(false)
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-2">1. Download the template</h2>
        <p className="text-sm text-gray-500 mb-3">
          One row per employee. Supports 1 evaluator with up to 2 approvers per employee,
          and Y/N skip columns for each evaluation stage.
        </p>
        <a href="/api/employees/bulk" className="btn-secondary inline-block">
          Download Template (.xlsx)
        </a>
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-2">2. Upload your filled-in file</h2>
        <input
          type="file"
          accept=".xlsx,.xls"
          onChange={e => setFile(e.target.files?.[0] ?? null)}
          className="block w-full text-sm text-gray-600 mb-4"
        />
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
            {error}
          </div>
        )}
        <div className="flex gap-3 justify-end">
          <button type="button" onClick={() => router.push('/employees')} className="btn-secondary">
            Back to Employees
          </button>
          <button
            type="button"
            onClick={handleUpload}
            disabled={!file || uploading}
            className="btn-primary disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
        </div>
      </div>

      {summary && (
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">Results</h2>
          <p className="text-sm mb-4">
            <span className="text-green-600 font-semibold">{summary.created} created</span>
            {' · '}
            <span className="text-red-600 font-semibold">{summary.failed} failed</span>
            {' '}out of {summary.results.length} rows
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="text-left px-3 py-2 font-medium text-gray-500">Row</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-500">Employee Code</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-500">Status</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-500">Error</th>
                </tr>
              </thead>
              <tbody>
                {summary.results.map(r => (
                  <tr key={r.row} className="border-t border-gray-100">
                    <td className="px-3 py-2">{r.row}</td>
                    <td className="px-3 py-2">{r.employeeCode || '—'}</td>
                    <td className="px-3 py-2">
                      {r.success
                        ? <span className="text-green-600 font-semibold">✓ Created</span>
                        : <span className="text-red-600 font-semibold">✗ Failed</span>}
                    </td>
                    <td className="px-3 py-2 text-gray-500">{r.error ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
