interface Employee {
  name:            string
  employeeEmail: string
  employeeCode:    string
  department:      string
  designation?:    string
  sectionIncharge?: string
  experience?:     string
  buddy?:          string
  trainerName:     string
  joiningDate:     string
  leavesAvailed:   number
  lateMarks:       number
  evalDate30?:     string
  evalDate60?:     string
  evalDate90?:     string
  evalDate180?:    string
  skippedPeriods?: number[]
}

function fmt(d: string | Date | undefined): string {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

function daysSince(d: string | Date): number {
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const join  = new Date(d); join.setHours(0, 0, 0, 0)
  return Math.round((today.getTime() - join.getTime()) / (1000 * 60 * 60 * 24))
}

function getEvalDate(stored: string | undefined, joining: string, days: number): Date {
  if (stored) { const d = new Date(stored); if (!isNaN(d.getTime())) return d }
  const d = new Date(joining); d.setDate(d.getDate() + days); return d
}

export default function EmployeeStatusCard({ employee: e }: { employee: Employee }) {
  const days = daysSince(e.joiningDate)

  const skipped = e.skippedPeriods ?? []

  const evalDates = {
    30:  getEvalDate(e.evalDate30,  e.joiningDate, 30),
    60:  getEvalDate(e.evalDate60,  e.joiningDate, 60),
    90:  getEvalDate(e.evalDate90,  e.joiningDate, 90),
    180: getEvalDate(e.evalDate180, e.joiningDate, 180),
  }

  const fields = [
    { label: 'Employee Code',    value: e.employeeCode },
    { label: 'Employee Email',    value: e.employeeEmail || '—' },
    { label: 'Designation',      value: e.designation     || '—' },
    { label: 'Department',       value: e.department },
    { label: 'Section Incharge', value: e.sectionIncharge || '—' },
    { label: 'Date of Joining',  value: fmt(e.joiningDate) },
    { label: 'Trainer',          value: e.trainerName },
    { label: 'Buddy',            value: e.buddy           || '—' },
    { label: 'Experience',       value: e.experience      || '—' },
    { label: 'Leaves Availed', value: (e.leavesAvailed as any)?.total?.toString() ?? '0' },
    { label: 'Late Marks',     value: (e.lateMarks as any)?.total?.toString()     ?? '0' },
  ]

  const evalFields = [
    { label: '30-Day Eval Due',  date: evalDates[30],  period: 30  },
    { label: '60-Day Eval Due',  date: evalDates[60],  period: 60  },
    { label: '90-Day Eval Due',  date: evalDates[90],  period: 90  },
    { label: '180-Day Eval Due', date: evalDates[180], period: 180 },
  ]

  return (
    <div className="card space-y-5">

      {/* ── Employee Info Grid ── */}
      <div>
        <h3 className="text-xs font-semibold text-gray-400 tracking-wide mb-3">
          Employee Information
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-y-4 gap-x-6">
          {fields.map(({ label, value }) => (
            <div key={label}>
              <p className="text-xs text-gray-400 mb-0.5">{label}</p>
              <p className="text-sm font-semibold text-gray-900">{value}</p>
            </div>
          ))}
        </div>
      </div>

      <hr className="border-gray-100" />

      {/* ── Eval Dates + Days Since Joining ── */}
      <div className="flex flex-wrap items-start gap-6">
        <div>
          <p className="text-xs text-gray-400 mb-0.5">Days Since Joining</p>
          <p className={`text-2xl font-bold ${days > 90 ? 'text-gray-400' : 'text-blue-600'}`}>
            {days}
          </p>
        </div>

        <div className="flex-1 grid grid-cols-1 sm:grid-cols-4 gap-4">
          {evalFields.map(({ label, date, period }) => {
            const isSkipped = skipped.includes(period)
            const today    = new Date(); today.setHours(0,0,0,0)
            const evalDay  = new Date(date); evalDay.setHours(0,0,0,0)
            const isPast   = !isSkipped && today > evalDay
            return (
              <div key={label}
                className={`rounded-xl px-4 py-3 border ${
                  isSkipped ? 'bg-gray-50 border-gray-200 opacity-60' :
                  isPast    ? 'bg-orange-50 border-orange-200' : 'bg-gray-50 border-gray-100'
                }`}>
                <p className={`text-xs font-medium mb-0.5 ${isSkipped ? 'text-gray-400' : isPast ? 'text-orange-500' : 'text-gray-400'}`}>
                  {label}
                </p>
                {isSkipped ? (
                  <p className="text-sm font-bold text-gray-400 line-through">Skipped</p>
                ) : (
                  <p className={`text-sm font-bold ${isPast ? 'text-orange-600' : 'text-gray-900'}`}>
                    {fmt(date.toISOString())}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}