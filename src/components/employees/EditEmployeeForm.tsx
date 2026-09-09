'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { DEPARTMENTS } from '@/lib/utils/constants'
import { addDays, format, parseISO, isValid } from 'date-fns'

function toInputDate(date: string | Date | null | undefined): string {
  if (!date) return ''
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  // Use UTC methods to prevent timezone shifting midnight dates
  const year  = d.getUTCFullYear()
  const month = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day   = String(d.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
``
function toDisplayDate(dateStr: string): string {
  if (!dateStr) return '—'
  try {
    return format(parseISO(dateStr), 'dd MMM yyyy')
  } catch {
    return '—'
  }
}

// Get eval date: use stored value if valid, else fall back to joining + N days
function resolveEvalDate(
  stored: string | null | undefined,
  joiningDate: string,
  days: number
): string {
  // If a valid stored date exists, use it
  if (stored) {
    const result = toInputDate(stored)
    if (result) return result
  }
  // Fallback: calculate from joining date
  if (joiningDate) {
    try {
      const base    = new Date(joiningDate)
      const shifted = new Date(
        Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + days)
      )
      const year  = shifted.getUTCFullYear()
      const month = String(shifted.getUTCMonth() + 1).padStart(2, '0')
      const day   = String(shifted.getUTCDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    } catch {
      return ''
    }
  }
  return ''
}

interface Evaluator {
  _id?:      string
  name:      string
  email:     string
  token30:   string
  token60:   string
  token90:   string
  token180:  string
  approvers: { name: string; email: string; approverToken?: string }[]  // ← add this
}

export default function EditEmployeeForm({ employee }: { employee: any }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState(false)

  // Normalize joining date first — MongoDB returns full ISO string
  const joiningDateInput = toInputDate(employee.joiningDate)

  // Core fields
  const [form, setForm] = useState({
  name:            employee.name            ?? '',
  employeeEmail: employee.employeeEmail ?? '',
  employeeCode:    employee.employeeCode    ?? '',
  designation:     employee.designation     ?? '',   // ← NEW
  department:      employee.department      ?? '',
  sectionIncharge: employee.sectionIncharge ?? '',   // ← NEW
  joiningDate:     joiningDateInput,
  trainerName:     employee.trainerName     ?? '',
  buddy:           employee.buddy           ?? '',   // ← NEW
  buddyContact:    employee.buddyContact    ?? '',
  experience:      employee.experience      ?? '',   // ← NEW
  leavesAvailed:   employee.leavesAvailed?.toString() ?? '0',
  lateMarks:       employee.lateMarks?.toString()     ?? '0',
})

  // Evaluation dates — fallback to joiningDate + period if not stored
  const [evalDate30, setEvalDate30] = useState(
    resolveEvalDate(employee.evalDate30, joiningDateInput, 30)
  )
  const [evalDate60, setEvalDate60] = useState(
    resolveEvalDate(employee.evalDate60, joiningDateInput, 60)
  )
  const [evalDate90, setEvalDate90] = useState(
    resolveEvalDate(employee.evalDate90, joiningDateInput, 90)
  )
  const [evalDate180, setEvalDate180] = useState(
    resolveEvalDate(employee.evalDate180, joiningDateInput, 180)
  )

  // Which stages this employee should skip (30/60/90/180)
  const [skippedPeriods, setSkippedPeriods] = useState<number[]>(employee.skippedPeriods ?? [])
  const toggleSkip = (period: number) =>
    setSkippedPeriods(p => p.includes(period) ? p.filter(x => x !== period) : [...p, period])

  // Evaluators
  const [evaluators, setEvaluators] = useState<Evaluator[]>(
  (employee.evaluators ?? []).map((ev: any) => ({
    ...ev,
    approvers: ev.approvers ?? [],   // ← ensure approvers array exists on load
  }))
)
  const updateEvaluator = (idx: number, field: string, value: string) =>
    setEvaluators(p => p.map((ev, i) => i === idx ? { ...ev, [field]: value } : ev))

  const addEvaluator = () =>
    setEvaluators(p => [...p, { name: '', email: '', token30: '', token60: '', token90: '', token180: '', approvers: [] }])
  const removeEvaluator = (idx: number) =>
    setEvaluators(p => p.filter((_, i) => i !== idx))

  const update = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))


const addApprover = (evIdx: number) =>
  setEvaluators(p => p.map((ev, i) =>
    i === evIdx
      ? { ...ev, approvers: [...ev.approvers, { name: '', email: '', approverToken: '' }] }
      : ev
  ))

const removeApprover = (evIdx: number, apIdx: number) =>
  setEvaluators(p => p.map((ev, i) =>
    i === evIdx
      ? { ...ev, approvers: ev.approvers.filter((_, j) => j !== apIdx) }
      : ev
  ))

const updateApprover = (evIdx: number, apIdx: number, field: string, value: string) =>
  setEvaluators(p => p.map((ev, i) =>
    i === evIdx
      ? { ...ev, approvers: ev.approvers.map((ap, j) =>
          j === apIdx ? { ...ap, [field]: value } : ap
        )}
      : ev
  ))

  // Recalculate eval dates when joining date changes
  const handleJoiningDateChange = (val: string) => {
  update('joiningDate', val)
  if (val) {
    try {
      // val from <input type="date"> is always "yyyy-MM-dd" — parse as UTC
      const [y, m, d] = val.split('-').map(Number)
      const addUTCDays = (days: number) => {
        const dt = new Date(Date.UTC(y, m - 1, d + days))
        return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`
      }
      setEvalDate30(addUTCDays(30))
      setEvalDate60(addUTCDays(60))
      setEvalDate90(addUTCDays(90))
      setEvalDate180(addUTCDays(180))
    } catch { /* invalid input, skip */ }
  }
}

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess(false)

    const res = await fetch(`/api/employees/${employee._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
  name:            form.name,
  employeeEmail:   form.employeeEmail,
  employeeCode:    form.employeeCode,
  designation:     form.designation,
  department:      form.department,
  sectionIncharge: form.sectionIncharge,
  joiningDate:     form.joiningDate,
  trainerName:     form.trainerName,
  buddy:           form.buddy,
  buddyContact:    form.buddyContact,
  experience:      form.experience,
  evalDate30,
  evalDate60,
  evalDate90,
  evalDate180,
  skippedPeriods,
  evaluators: evaluators.map(ev => ({
    _id:     ev._id,
    name:    ev.name,
    email:   ev.email,
    token30: ev.token30,
    token60: ev.token60,
    token90: ev.token90,
    token180: ev.token180,
    approvers: ev.approvers.map(ap => ({   // ← add this
    name:          ap.name,
    email:         ap.email,
    approverToken: ap.approverToken ?? '',
  })),
  })),
}),
    })

    const data = await res.json()
    if (!res.ok) {
      setError(data.error || 'Update failed')
    } else {
      setSuccess(true)
      setTimeout(() => router.push(`/employees/${employee._id}`), 1000)
    }
    setLoading(false)
  }

  const evalPeriods = [
    { period: 30,  label: '30-Day Evaluation',  color: 'blue',   value: evalDate30,  set: setEvalDate30 },
    { period: 60,  label: '60-Day Evaluation',  color: 'purple', value: evalDate60,  set: setEvalDate60 },
    { period: 90,  label: '90-Day Evaluation',  color: 'green',  value: evalDate90,  set: setEvalDate90 },
    { period: 180, label: '6-Month Evaluation', color: 'teal',   value: evalDate180, set: setEvalDate180 },
  ]

  const colorMap: Record<string, string> = {
    blue:   'border-blue-200   bg-blue-50   text-blue-700',
    purple: 'border-purple-200 bg-purple-50 text-purple-700',
    green:  'border-green-200  bg-green-50  text-green-700',
    teal:   'border-teal-200   bg-teal-50   text-teal-700',
  }

  const ringMap: Record<string, string> = {
    blue:   'focus:ring-blue-500',
    purple: 'focus:ring-purple-500',
    green:  'focus:ring-green-500',
    teal:   'focus:ring-teal-500',
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">

      {/* ── Employee Details ── */}
<div className="card">
  <h2 className="font-semibold text-gray-900 mb-4">Employee Details</h2>
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

    <div>
      <label className="form-label">Employee Code *</label>
      <input className="form-input" value={form.employeeCode}
        onChange={e => update('employeeCode', e.target.value.toUpperCase())}
        placeholder="EMP001" required />
    </div>

    <div>
      <label className="form-label">Full Name *</label>
      <input className="form-input" value={form.name}
        onChange={e => update('name', e.target.value)}
        placeholder="John Doe" required />
    </div>
    <div>
  <label className="form-label">Employee Email *</label>
  <input
    type="email"
    className="form-input"
    value={form.employeeEmail}
    onChange={e => update('employeeEmail', e.target.value.toLowerCase())}
    placeholder="employee@envirocarelabs.com"
    required
  />
</div>
    <div>
      <label className="form-label">Designation *</label>
      <input className="form-input" value={form.designation}
        onChange={e => update('designation', e.target.value)}
        placeholder="e.g. Sales Executive" required />
    </div>

    <div>
      <label className="form-label">Department *</label>
      <select className="form-input" value={form.department}
        onChange={e => update('department', e.target.value)} required>
        <option value="">Select Department</option>
        {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
      </select>
    </div>

    <div>
      <label className="form-label">Section Incharge *</label>
      <input className="form-input" value={form.sectionIncharge}
        onChange={e => update('sectionIncharge', e.target.value)}
        placeholder="Section Incharge Name" required />
    </div>

    <div>
      <label className="form-label">Date of Joining *</label>
      <input type="date" className="form-input" value={form.joiningDate}
        onChange={e => handleJoiningDateChange(e.target.value)} required />
    </div>

    <div>
      <label className="form-label">Trainer Name *</label>
      <input className="form-input" value={form.trainerName}
        onChange={e => update('trainerName', e.target.value)}
        placeholder="Trainer Name" required />
    </div>

    <div>
      <label className="form-label">Buddy</label>
      <input className="form-input" value={form.buddy}
        onChange={e => update('buddy', e.target.value)}
        placeholder="Buddy Name (optional)" />
    </div>

    <div>
      <label className="form-label">Buddy Contact (WhatsApp)</label>
      <input
        type="tel"
        className="form-input"
        value={form.buddyContact}
        onChange={e => update('buddyContact', e.target.value)}
        placeholder="e.g. 919876543210 (with country code)"
      />
    </div>

    <div className="md:col-span-2">
      <label className="form-label">Prior Experience</label>
      <input className="form-input" value={form.experience}
        onChange={e => update('experience', e.target.value)}
        placeholder="e.g. 2 years in retail sales" />
    </div>

  </div>
</div>

      {/* ── Evaluation Dates ── */}
      <div className="card">
        <div className="flex items-start justify-between mb-1">
          <h2 className="font-semibold text-gray-900">Evaluation Dates</h2>
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
            Auto-recalculates if joining date changes
          </span>
        </div>
        <p className="text-sm text-gray-400 mb-4">
          Adjust evaluation due dates independently if needed.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {evalPeriods.map(({ period, label, color, value, set }) => {
            const skipped = skippedPeriods.includes(period)
            return (
            <div key={label}
              className={`rounded-xl border-2 p-4 transition ${skipped ? 'border-gray-200 bg-gray-100 opacity-60' : value ? colorMap[color] : 'border-gray-200 bg-gray-50'}`}>
              <div className="flex items-center justify-between mb-2">
                <p className={`text-xs font-semibold camelcase tracking-wide ${skipped ? 'text-gray-400 line-through' : ''}`}>
                  {label}
                </p>
                <label className="flex items-center gap-1 text-[11px] text-gray-500 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={skipped}
                    onChange={() => toggleSkip(period)}
                    className="rounded border-gray-300"
                  />
                  Skip
                </label>
              </div>
              <p className="text-base font-bold mb-3">{value ? toDisplayDate(value) : '—'}</p>
              <div>
                <label className="text-xs opacity-70 mb-1 block">Edit Date</label>
                <input
                  type="date"
                  value={value}
                  onChange={e => set(e.target.value)}
                  disabled={skipped}
                  className={`w-full px-3 py-1.5 text-sm border border-current border-opacity-30 rounded-lg bg-white bg-opacity-60 outline-none focus:ring-2 focus:border-transparent disabled:opacity-40 disabled:cursor-not-allowed ${ringMap[color]}`}
                />
              </div>
              {value && form.joiningDate && (
                <p className="text-xs opacity-60 mt-2">
                  {Math.round(
                    (parseISO(value).getTime() - parseISO(form.joiningDate).getTime())
                    / (1000 * 60 * 60 * 24)
                  )} days from joining
                </p>
              )}
            </div>
          )})}
        </div>
      </div>

      {/* ── Evaluators ── */}
      <div className="card">
  <div className="flex items-center justify-between mb-4">
    <div>
      <h2 className="font-semibold text-gray-900">Evaluators</h2>
      <p className="text-xs text-gray-400 mt-0.5">
        Existing evaluator links stay valid. New evaluators get fresh tokens on save.
      </p>
    </div>
    <button
      type="button"
      onClick={addEvaluator}
      className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
    >
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
      </svg>
      Add Evaluator
    </button>
  </div>

  {evaluators.length === 0 && (
    <div className="text-center py-6 text-gray-400 text-sm border-2 border-dashed border-gray-200 rounded-xl">
      No evaluators yet. Click "Add Evaluator" to add one.
    </div>
  )}

  <div className="space-y-3">
    {evaluators.map((ev, idx) => {
      const isExisting = !!(ev.token30 || ev.token60 || ev.token90 || ev.token180)
      return (
        <div key={idx} className={`p-4 rounded-xl border ${isExisting ? 'bg-gray-50 border-gray-200' : 'bg-blue-50 border-blue-200'}`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600">
                {ev.name ? ev.name.charAt(0).toUpperCase() : idx + 1}
              </div>
              <span className="text-xs font-medium text-gray-500">
                Evaluator {idx + 1}
              </span>
              {isExisting ? (
                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                  ✓ Existing
                </span>
              ) : (
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                  ✦ New
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeEvaluator(idx)}
              className="text-gray-400 hover:text-red-500 transition p-1 rounded"
              title="Remove evaluator"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Name *</label>
              <input
                className="form-input"
                value={ev.name}
                onChange={e => updateEvaluator(idx, 'name', e.target.value)}
                placeholder="Evaluator Name"
                required
              />
            </div>
            <div>
              <label className="form-label">Email *</label>
              <input
                type="email"
                className="form-input"
                value={ev.email}
                onChange={e => updateEvaluator(idx, 'email', e.target.value)}
                placeholder="evaluator@company.com"
                required
              />
            </div>
          </div>

          {isExisting && (
            <p className="text-xs text-gray-400 mt-2">
              🔗 Evaluation links for this evaluator remain active after saving.
            </p>
          )}
          {/* ── Approvers for this evaluator ── NEW BLOCK ── */}
      <div className="mt-3 pt-3 border-t border-gray-100">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-gray-500 camelcase tracking-wide">
  Approvers <span className="font-normal text-gray-400">(sequential — top to bottom)</span>
</span>
          <button
            type="button"
            onClick={() => addApprover(idx)}
            className="text-xs text-orange-600 hover:text-orange-700 font-medium"
          >
            + Add Approver
          </button>
        </div>

        {ev.approvers.length === 0 && (
          <p className="text-xs text-gray-400 italic">No approvers for this evaluator.</p>
        )}

        <div className="space-y-2">
          {ev.approvers.map((ap, apIdx) => {
            const isExistingAp = !!ap.approverToken
            return (
              <div key={apIdx} className="flex items-center gap-2 bg-orange-50
                border border-orange-100 rounded-lg px-3 py-2">
                <div className="flex items-center gap-1.5 shrink-0">
  <span className="w-5 h-5 rounded-full bg-orange-200 flex items-center justify-center text-xs font-bold text-orange-700">
    {apIdx + 1}
  </span>
  {apIdx > 0 && (
    <span className="text-xs text-gray-400 whitespace-nowrap">← approves after #{apIdx}</span>
  )}
</div>
                <input
                  type="text"
                  value={ap.name}
                  onChange={e => updateApprover(idx, apIdx, 'name', e.target.value)}
                  placeholder="Approver Name"
                  className="flex-1 text-xs border border-orange-200 rounded-lg px-2 py-1.5
                    focus:ring-2 focus:ring-orange-400 outline-none bg-white"
                />
                <input
                  type="email"
                  value={ap.email}
                  onChange={e => updateApprover(idx, apIdx, 'email', e.target.value)}
                  placeholder="approver@company.com"
                  className="flex-1 text-xs border border-orange-200 rounded-lg px-2 py-1.5
                    focus:ring-2 focus:ring-orange-400 outline-none bg-white"
                />
                {isExistingAp && (
                  <span className="text-xs text-orange-500 shrink-0" title="Token preserved">
                    🔗
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removeApprover(idx, apIdx)}
                  className="text-gray-400 hover:text-red-500 shrink-0 text-sm"
                >
                  ✕
                </button>
              </div>
            )
          })}
        </div>
      </div>
      {/* ── End approvers block ── */}

        </div>
      )
    })}
  </div>
</div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
          ✅ Employee updated! Redirecting...
        </div>
      )}

      <div className="flex gap-3 justify-end">
        <button type="button" onClick={() => router.back()} className="btn-secondary">Cancel</button>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  )
}