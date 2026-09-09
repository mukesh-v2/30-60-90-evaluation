'use client'
import { useState } from 'react'

function IconCheck({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  )
}

interface MonthlyEntry {
  month1: number
  month2: number
  month3: number
  month4: number
  month5: number
  month6: number
  total:  number
  remark: string
}

interface Props {
  employeeId: string
  joiningDate: string
  leavesAvailed: MonthlyEntry
  lateMarks:     MonthlyEntry
  readonly?: boolean
}

const defaultEntry = (): MonthlyEntry => ({ month1: 0, month2: 0, month3: 0, month4: 0, month5: 0, month6: 0, total: 0, remark: '' })

function getMonthName(joiningDate: string, offset: number): string {
  const d = new Date(joiningDate)
  d.setMonth(d.getMonth() + offset)
  return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
}

export default function AttendanceTable({
  employeeId, joiningDate,
  leavesAvailed: initLeaves,
  lateMarks:     initLate,
  readonly = false,
}: Props) {
  const [leaves,   setLeaves]   = useState<MonthlyEntry>(initLeaves   ?? defaultEntry())
  const [late,     setLate]     = useState<MonthlyEntry>(initLate     ?? defaultEntry())
  const [saving,   setSaving]   = useState(false)
  const [saved,    setSaved]    = useState(false)
  const [error,    setError]    = useState('')

  const months = [
    { key: 'month1', label: getMonthName(joiningDate, 0) },
    { key: 'month2', label: getMonthName(joiningDate, 1) },
    { key: 'month3', label: getMonthName(joiningDate, 2) },
    { key: 'month4', label: getMonthName(joiningDate, 3) },
    { key: 'month5', label: getMonthName(joiningDate, 4) },
    { key: 'month6', label: getMonthName(joiningDate, 5) },
  ]

  // Auto-calculate total when month values change
  const updateLeaves = (field: string, value: string) => {
  setLeaves(p => {
    const updated = {
      ...p,
      [field]: field === 'remark' ? value : (Number(value) || 0),
    }
    if (field !== 'total' && field !== 'remark') {
      updated.total = updated.month1 + updated.month2 + updated.month3 + updated.month4 + updated.month5 + updated.month6
    }
    return updated
  })
  setSaved(false)
}

  const updateLate = (field: string, value: string) => {
  setLate(p => {
    const updated = {
      ...p,
      [field]: field === 'remark' ? value : (Number(value) || 0),
    }
    if (field !== 'total' && field !== 'remark') {
      updated.total = updated.month1 + updated.month2 + updated.month3 + updated.month4 + updated.month5 + updated.month6
    }
    return updated
  })
  setSaved(false)
}

  const handleSave = async () => {
    setSaving(true); setError('')
    const res  = await fetch(`/api/employees/${employeeId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leavesAvailed: leaves, lateMarks: late }),
    })
    if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 3000) }
    else { const d = await res.json(); setError(d.error || 'Save failed') }
    setSaving(false)
  }

  const rows = [
    {
      label:  'Leaves Availed',
      data:   leaves,
      update: updateLeaves,
      color:  'blue',
    },
    {
      label:  'Late Marks',
      data:   late,
      update: updateLate,
      color:  'orange',
    },
  ]

  return (
    <div className="card p-0 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <h3 className="font-semibold text-gray-900">Monthly Attendance</h3>
        {!readonly && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-1.5 rounded-lg transition disabled:opacity-50 flex items-center gap-1.5"
          >
            {saving ? 'Saving...' : saved ? <><IconCheck className="w-3.5 h-3.5" /> Saved</> : 'Save'}
          </button>
        )}
      </div>

      {error && (
        <p className="text-xs text-red-600 px-5 py-2 bg-red-50">{error}</p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-5 py-3 font-medium text-gray-500 w-36">Metric</th>
              {months.map(m => (
                <th key={m.key} className="text-center px-4 py-3 font-medium text-gray-500">{m.label}</th>
              ))}
              <th className="text-center px-4 py-3 font-medium text-gray-500">Total</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Remark</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ label, data, update, color }) => (
              <tr key={label} className="border-b border-gray-50 last:border-0">
                <td className="px-5 py-3">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    color === 'blue'
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-orange-50 text-orange-700'
                  }`}>
                    {label}
                  </span>
                </td>

                {/* Month inputs */}
                {(['month1', 'month2', 'month3', 'month4', 'month5', 'month6'] as const).map(key => (
                  <td key={key} className="px-4 py-3 text-center">
                    {readonly ? (
                      <span className="font-semibold text-gray-900">{data[key]}</span>
                    ) : (
                      <input
                        type="number" min="0"
                        value={data[key]}
                        onChange={e => update(key, e.target.value)}
                        className="w-16 text-center border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                      />
                    )}
                  </td>
                ))}

                {/* Auto-calculated Total */}
                <td className="px-4 py-3 text-center">
                  <span className={`font-bold text-base ${
                    color === 'blue' ? 'text-blue-600' : 'text-orange-600'
                  }`}>
                    {data.total}
                  </span>
                </td>

                {/* Remark */}
                <td className="px-4 py-3">
                  {readonly ? (
                    <span className="text-gray-500 text-xs">{data.remark || '—'}</span>
                  ) : (
                    <input
                      type="text"
                      value={data.remark}
                      onChange={e => update('remark', e.target.value)}
                      placeholder="Add remark..."
                      className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}