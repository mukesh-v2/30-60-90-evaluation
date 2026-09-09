'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { DEPARTMENTS } from '@/lib/utils/constants'
import { addDays, format, parseISO } from 'date-fns'
import { buildWhatsAppUrl, buildWhatsAppMessage } from '@/lib/whatsapp'

interface ApproverInput {
  name:  string
  email: string
}

interface EvaluatorInput {
  name:      string
  email:     string
  approvers: ApproverInput[]  // ← nested here
}

// Helper: Date object → "yyyy-MM-dd" string for <input type="date">
function toInputDate(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

// Helper: Display format for the readonly label
function toDisplayDate(dateStr: string): string {
  if (!dateStr) return '—'
  return format(parseISO(dateStr), 'dd MMM yyyy')
}

export default function EmployeeForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  const [form, setForm] = useState({
  employeeCode:    '',
  name:            '',
  employeeEmail: '',
  designation:     '',
  department:      '',
  sectionIncharge: '',
  joiningDate:     '',
  trainerName:     '',
  buddy:           '',
  buddyContact:    '',
  experience:      '',
})
  const [waUrl, setWaUrl] = useState<string | null>(null)

 const [leaves, setLeaves] = useState({ month1: 0, month2: 0, month3: 0, month4: 0, month5: 0, month6: 0, total: 0, remark: '' })
 const [late,   setLate]   = useState({ month1: 0, month2: 0, month3: 0, month4: 0, month5: 0, month6: 0, total: 0, remark: '' })

 const updateLeaves = (field: string, value: string) => {
  setLeaves(p => {
    const updated = { ...p, [field]: field === 'remark' ? value : (Number(value) || 0) }
    if (field !== 'total' && field !== 'remark') {
      updated.total = updated.month1 + updated.month2 + updated.month3 + updated.month4 + updated.month5 + updated.month6
    }
    return updated
  })
}

const updateLate = (field: string, value: string) => {
  setLate(p => {
    const updated = { ...p, [field]: field === 'remark' ? value : (Number(value) || 0) }
    if (field !== 'total' && field !== 'remark') {
      updated.total = updated.month1 + updated.month2 + updated.month3 + updated.month4 + updated.month5 + updated.month6
    }
    return updated
  })
}

function getMonthLabel(joiningDate: string, offset: number): string {
  if (!joiningDate) return `Month ${offset + 1}`
  try {
    const d = new Date(joiningDate)
    d.setMonth(d.getMonth() + offset)
    return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
  } catch { return `Month ${offset + 1}` }
}

  // Editable evaluation dates
  const [evalDate30, setEvalDate30] = useState('')
  const [evalDate60, setEvalDate60] = useState('')
  const [evalDate90, setEvalDate90] = useState('')
  const [evalDate180, setEvalDate180] = useState('')

  // Which stages this employee should skip (30/60/90/180)
  const [skippedPeriods, setSkippedPeriods] = useState<number[]>([])
  const toggleSkip = (period: number) =>
    setSkippedPeriods(p => p.includes(period) ? p.filter(x => x !== period) : [...p, period])

  const [evaluators, setEvaluators] = useState<EvaluatorInput[]>([
  { name: '', email: '', approvers: [] }   // ← approvers nested inside
])
  // Auto-calculate eval dates when joining date changes
  useEffect(() => {
    if (!form.joiningDate) {
      setEvalDate30('')
      setEvalDate60('')
      setEvalDate90('')
      setEvalDate180('')
      return
    }
    const joining = parseISO(form.joiningDate)
    setEvalDate30(toInputDate(addDays(joining, 30)))
    setEvalDate60(toInputDate(addDays(joining, 60)))
    setEvalDate90(toInputDate(addDays(joining, 90)))
    setEvalDate180(toInputDate(addDays(joining, 180)))
  }, [form.joiningDate])

  const update = (field: string, value: string) =>
    setForm(p => ({ ...p, [field]: value }))

  const updateEvaluator = (idx: number, field: string, value: string) =>
    setEvaluators(p => p.map((ev, i) => i === idx ? { ...ev, [field]: value } : ev))

  const addEvaluator = () =>
  setEvaluators(p => [...p, { name: '', email: '', approvers: [] }])
  const removeEvaluator = (idx: number) => setEvaluators(p => p.filter((_, i) => i !== idx))

  const addApprover = (evIdx: number) =>
  setEvaluators(p => p.map((ev, i) =>
    i === evIdx
      ? { ...ev, approvers: [...ev.approvers, { name: '', email: '' }] }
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


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const payload = {
  ...form,
  evaluators: evaluators
  .filter(ev => ev.name && ev.email)
  .map(ev => ({
    name:      ev.name,
    email:     ev.email,
    approvers: ev.approvers.filter(ap => ap.name && ap.email),  // ← nested
  })),
  evalDate30,
  evalDate60,
  evalDate90,
  evalDate180,
  skippedPeriods,
  leavesAvailed: leaves,   // ← now object
  lateMarks:     late,     // ← now object
}

    const res  = await fetch('/api/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await res.json()

    if (!res.ok) {
      setError(data.error || 'Something went wrong')
    } else if (form.buddyContact && form.buddy) {
      setWaUrl(buildWhatsAppUrl(form.buddyContact, form.buddy, form.name, form.joiningDate))
    } else {
      router.push('/employees')
      router.refresh()
    }
    setLoading(false)
  }

  const evalPeriods = [
    { period: 30, label: '30-Day Evaluation',  color: 'blue',   value: evalDate30,  set: setEvalDate30 },
    { period: 60, label: '60-Day Evaluation',  color: 'purple', value: evalDate60,  set: setEvalDate60 },
    { period: 90, label: '90-Day Evaluation',  color: 'green',  value: evalDate90,  set: setEvalDate90 },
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
    <>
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
        onChange={e => update('joiningDate', e.target.value)} required />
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
          {form.joiningDate && (
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
              Auto-calculated · editable
            </span>
          )}
        </div>
        <p className="text-sm text-gray-400 mb-4">
          {form.joiningDate
            ? 'Dates are auto-filled from the joining date. You can adjust them if needed.'
            : 'Select a joining date above to auto-fill evaluation dates.'}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {evalPeriods.map(({ period, label, color, value, set }) => {
            const skipped = skippedPeriods.includes(period)
            return (
            <div key={label}
              className={`rounded-xl border-2 p-4 transition ${skipped ? 'border-gray-200 bg-gray-100 opacity-60' : value ? colorMap[color] : 'border-gray-200 bg-gray-50'}`}>
                <div className="flex items-center justify-between mb-2">
                  <p className={`text-xs font-semibold camelcase tracking-wide ${skipped ? 'text-gray-400 line-through' : value ? '' : 'text-gray-400'}`}>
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

              {/* Display date in readable format */}
              <p className="text-base font-bold mb-3">
                {value ? toDisplayDate(value) : '—'}
              </p>

              {/* Editable date input */}
              <div>
                <label className="text-xs text-current opacity-70 mb-1 block">Edit Date</label>
                <input
                  type="date"
                  value={value}
                  onChange={e => set(e.target.value)}
                  disabled={!form.joiningDate || skipped}
                  className={`w-full px-3 py-1.5 text-sm border border-current border-opacity-30 rounded-lg bg-white bg-opacity-60 outline-none focus:ring-2 focus:border-transparent disabled:opacity-40 disabled:cursor-not-allowed ${ringMap[color]}`}
                />
              </div>

              {/* Show how many days from joining */}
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

      {/* ── Monthly Attendance ── */}
<div className="card">
  <div className="flex items-center justify-between mb-1">
    <h2 className="font-semibold text-gray-900">Monthly Attendance</h2>
    <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
      Optional · can be edited later
    </span>
  </div>
  <p className="text-sm text-gray-400 mb-4">
    {form.joiningDate
      ? 'Month labels are based on the joining date.'
      : 'Select a joining date above to see month labels.'}
  </p>

  <div className="overflow-x-auto">
    <table className="w-full text-sm">
      <thead>
        <tr className="bg-gray-50 rounded-lg">
          <th className="text-left px-4 py-2.5 font-medium text-gray-500 w-36 rounded-l-lg">Metric</th>
          {[0, 1, 2, 3, 4, 5].map(i => (
            <th key={i} className="text-center px-4 py-2.5 font-medium text-gray-500">
              {getMonthLabel(form.joiningDate, i)}
            </th>
          ))}
          <th className="text-center px-4 py-2.5 font-medium text-gray-500">Total</th>
          <th className="text-left px-4 py-2.5 font-medium text-gray-500 rounded-r-lg">Remark</th>
        </tr>
      </thead>
      <tbody>
        {[
          { label: 'Leaves Availed', data: leaves, update: updateLeaves, color: 'blue' },
          { label: 'Late Marks',     data: late,   update: updateLate,   color: 'orange' },
        ].map(({ label, data, update, color }) => (
          <tr key={label} className="border-t border-gray-100">
            <td className="px-4 py-3">
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                color === 'blue' ? 'bg-blue-50 text-blue-700' : 'bg-orange-50 text-orange-700'
              }`}>
                {label}
              </span>
            </td>
            {(['month1', 'month2', 'month3', 'month4', 'month5', 'month6'] as const).map(key => (
              <td key={key} className="px-4 py-3 text-center">
                <input
                  type="number" min="0"
                  value={data[key]}
                  onChange={e => update(key, e.target.value)}
                  className="w-16 text-center border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </td>
            ))}
            <td className="px-4 py-3 text-center">
              <span className={`font-bold text-base ${
                color === 'blue' ? 'text-blue-600' : 'text-orange-600'
              }`}>
                {data.total}
              </span>
            </td>
            <td className="px-4 py-3">
              <input
                type="text"
                value={data.remark}
                onChange={e => update('remark', e.target.value)}
                placeholder="Add remark..."
                className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
</div>

      {/* ── Evaluators ── */}
<div className="card">
  <div className="flex items-center justify-between mb-3">
    <h3 className="font-semibold text-gray-900">Evaluators *</h3>
    <button type="button" onClick={addEvaluator} className="btn-secondary text-sm">
      + Add Evaluator
    </button>
  </div>

  <div className="space-y-4">
    {evaluators.map((ev, idx) => (
      <div key={idx} className="border border-gray-100 rounded-xl p-4">

        {/* Evaluator name / email row */}
        <div className="flex items-start gap-3">
          <div className="flex-1 grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Name *</label>
              <input
                type="text"
                value={ev.name}
                onChange={e => updateEvaluator(idx, 'name', e.target.value)}
                placeholder="Evaluator Name"
                className="form-input"
                required
              />
            </div>
            <div>
              <label className="form-label">Email *</label>
              <input
                type="email"
                value={ev.email}
                onChange={e => updateEvaluator(idx, 'email', e.target.value)}
                placeholder="evaluator@company.com"
                className="form-input"
                required
              />
            </div>
          </div>
          {evaluators.length > 1 && (
            <button
              type="button"
              onClick={() => removeEvaluator(idx)}
              className="mt-6 text-red-400 hover:text-red-600 text-lg"
            >
              ✕
            </button>
          )}
        </div>

        {/* ── Approvers for this evaluator ── */}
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
            <p className="text-xs text-gray-400 italic">
              No approvers for this evaluator.
            </p>
          )}

          <div className="space-y-2">
            {ev.approvers.map((ap, apIdx) => (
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
                <button
                  type="button"
                  onClick={() => removeApprover(idx, apIdx)}
                  className="text-gray-400 hover:text-red-500 shrink-0 text-sm"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>

      </div>
    ))}
  </div>
</div>
      

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="flex gap-3 justify-end">
        <button type="button" onClick={() => router.back()} className="btn-secondary">
          Cancel
        </button>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Saving...' : 'Save Employee'}
        </button>
      </div>
    </form>

    {/* WhatsApp confirmation modal */}
    {waUrl && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center shrink-0">
              <img src="https://img.icons8.com/color/48/whatsapp--v1.png" alt="WhatsApp" className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Send WhatsApp Message to Buddy?</h3>
              <p className="text-sm text-gray-500">
                Notify <strong>{form.buddy}</strong> that they have been assigned as buddy for <strong>{form.name}</strong>.
              </p>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 text-xs text-gray-600 leading-relaxed mb-5 max-h-40 overflow-y-auto whitespace-pre-wrap">
            {buildWhatsAppMessage(form.buddy, form.name, form.joiningDate)}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                window.open(waUrl, '_blank')
                router.push('/employees')
                router.refresh()
              }}
              className="flex-1 py-2.5 rounded-xl bg-green-500 hover:bg-green-600 text-white font-semibold text-sm transition flex items-center justify-center gap-2"
            >
              Open WhatsApp
            </button>
            <button
              type="button"
              onClick={() => {
                router.push('/employees')
                router.refresh()
              }}
              className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 font-semibold text-sm transition"
            >
              Skip
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  )
}