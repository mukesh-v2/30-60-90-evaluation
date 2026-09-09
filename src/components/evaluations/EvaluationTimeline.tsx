'use client'
import { useEffect, useState } from 'react'

interface Evaluator {
  email: string
  name:  string
}

interface Evaluation {
  period:         number
  status:         'pending' | 'submitted' | 'approved'  // ← add approved
  submittedAt?:   string
  reviewDate?:    string
  evaluatorEmail: string
}

interface Employee {
  joiningDate: string
  evalDate30?: string
  evalDate60?: string
  evalDate90?: string
  evalDate180?: string
  skippedPeriods?: number[]
}

interface Props {
  employee:   Employee
  evaluators: Evaluator[]        // ← NEW
  evaluations: Evaluation[]
}

function daysBetween(a: Date | string, b: Date | string): number {
  const da = new Date(a); da.setHours(0, 0, 0, 0)
  const db = new Date(b); db.setHours(0, 0, 0, 0)
  return Math.round((db.getTime() - da.getTime()) / (1000 * 60 * 60 * 24))
}

function fmt(d: Date | string): string {
  return new Date(d).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

export default function EvaluationTimeline({ employee, evaluators, evaluations }: Props) {
  const [animated, setAnimated] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 150)
    return () => clearTimeout(t)
  }, [])

  const joining   = new Date(employee.joiningDate)
  const today     = new Date(); today.setHours(0, 0, 0, 0)
  const skipped   = employee.skippedPeriods ?? []

  const getEvalDate = (period: 30 | 60 | 90 | 180): Date => {
    const stored = { 30: employee.evalDate30, 60: employee.evalDate60, 90: employee.evalDate90, 180: employee.evalDate180 }[period]
    if (stored) {
      const d = new Date(stored)
      if (!isNaN(d.getTime())) return d
    }
    const d = new Date(joining)
    d.setDate(d.getDate() + period)
    return d
  }

  const date30  = getEvalDate(30)
  const date60  = getEvalDate(60)
  const date90  = getEvalDate(90)
  const date180 = getEvalDate(180)

  const totalDays = Math.max(daysBetween(joining, date180), 1)
  const todayDays = daysBetween(joining, today)
  const todayPct  = Math.min(Math.max((todayDays / totalDays) * 100, 0), 100)
  const pct = (date: Date) =>
    Math.min(Math.max((daysBetween(joining, date) / totalDays) * 100, 0), 100)

  // ── KEY FIX: denominator = current active evaluators count ──
  const activeEmails = evaluators.map(ev => ev.email.toLowerCase())

  const getStatus = (period: number) => {
    // Only count evaluations belonging to current active evaluators
    const activeEvs = evaluations.filter(
  e => e.period === period &&
       (e.status === 'submitted' || e.status === 'approved') &&  // ← include approved
       activeEmails.includes(e.evaluatorEmail?.toLowerCase())
)
    const total     = activeEmails.length          // always = current evaluators
    const submitted = activeEvs.length             // only active evaluators' submissions
    return {
      total,
      submitted,
      allDone: total > 0 && submitted === total,
    }
  }

  const nodes = [
    { period: 30,  date: date30,  pct: pct(date30),  status: getStatus(30)  },
    { period: 60,  date: date60,  pct: pct(date60),  status: getStatus(60)  },
    { period: 90,  date: date90,  pct: pct(date90),  status: getStatus(90)  },
    { period: 180, date: date180, pct: 100,          status: getStatus(180) },
  ]

  return (
    <>
      <style>{`
        @keyframes tl-scale-in {
          0%   { transform: translate(-50%, -50%) scale(0); opacity: 0; }
          70%  { transform: translate(-50%, -50%) scale(1.15); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
        }
        @keyframes tl-progress {
          from { width: 0%; }
        }
        @keyframes tl-fade-up {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes tl-today-pop {
          0%   { transform: translate(-50%, -50%) scale(0); }
          70%  { transform: translate(-50%, -50%) scale(1.3); }
          100% { transform: translate(-50%, -50%) scale(1); }
        }
        .tl-node     { animation: tl-scale-in 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
        .tl-label    { animation: tl-fade-up  0.4s ease both; }
        .tl-progress { animation: tl-progress 1.4s cubic-bezier(0.4, 0, 0.2, 1) both; }
        .tl-today    { animation: tl-today-pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
      `}</style>

      <div className="card overflow-visible">
        <h2 className="text-lg font-semibold text-gray-900 mb-10">Evaluation Timeline</h2>

        {/* Track area — inset horizontally so edge nodes stay inside card */}
<div className="relative px-8 mx-2" style={{ paddingTop: '28px', paddingBottom: '72px' }}>

  {/* ── Track background ── */}
  <div className="relative h-2.5 bg-gray-100 rounded-full">

    {/* Animated progress fill */}
    <div
      className={`absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-blue-400 via-blue-500 to-blue-600 ${animated ? 'tl-progress' : ''}`}
      style={{
        width:             `${todayPct}%`,
        animationDelay:    '0.3s',
        animationDuration: '1.4s',
        animationFillMode: 'both',
      }}
    />

    {/* ── Today marker ── */}
    {todayPct > 1 && todayPct < 99 && (
      <div
        className="absolute top-1/2 z-30"
        style={{ left: `${todayPct}%` }}
      >
        <div
          className={`tl-today w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-lg shadow-blue-200 ${animated ? '' : 'opacity-0'}`}
          style={{
            position:          'absolute',
            transform:         'translate(-50%, -50%)',
            animationDelay:    '1.2s',
            animationFillMode: 'both',
          }}
        />
        {animated && (
          <div
            className="absolute rounded-full border-2 border-blue-400 animate-ping opacity-60"
            style={{ width: '24px', height: '24px', top: '-12px', left: '-12px' }}
          />
        )}
        <div
          className={`tl-label absolute left-1/2 -translate-x-1/2 ${animated ? '' : 'opacity-0'}`}
          style={{ bottom: '14px', animationDelay: '1.4s', animationFillMode: 'both' }}
        >
          <span className="bg-blue-600 text-white text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap shadow-md">
            Day {todayDays}
          </span>
        </div>
      </div>
    )}

    {/* ── Nodes ── */}
    {nodes.map(({ period, date, pct: nodePct, status }, i) => {
      const isSkipped   = skipped.includes(period)
      const isDue       = !isSkipped && todayDays >= daysBetween(joining, date)
      const isOverdue   = isDue && !status.allDone
      const isSubmitted = !isSkipped && status.allDone

      const bgColor     = isSkipped ? 'bg-gray-200' : isSubmitted ? 'bg-green-500' : isOverdue ? 'bg-orange-500' : isDue ? 'bg-orange-400' : 'bg-gray-300'
      const shadowColor = isSkipped ? 'shadow-gray-100' : isSubmitted ? 'shadow-green-200' : isOverdue ? 'shadow-orange-200' : 'shadow-gray-200'
      const ringColor   = isSkipped ? 'ring-gray-50' : isSubmitted ? 'ring-green-100'   : isOverdue ? 'ring-orange-100'   : 'ring-gray-100'
      const labelColor  = isSkipped ? 'text-gray-400' : isSubmitted ? 'text-green-600'   : isOverdue ? 'text-orange-500'   : 'text-gray-400'

      return (
        <div
          key={period}
          className="absolute top-1/2 z-20"
          style={{ left: `${nodePct}%` }}
        >
          {/* Circle */}
          <div
            className={`tl-node w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm text-white shadow-lg ring-4 ${bgColor} ${shadowColor} ${ringColor} ${animated ? '' : 'opacity-0'}`}
            style={{
              position:          'absolute',
              transform:         'translate(-50%, -50%)',
              animationDelay:    `${0.4 + i * 0.18}s`,
              animationFillMode: 'both',
            }}
          >
            {isSubmitted ? (
              <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
              </svg>
            ) : period}
            {isOverdue && animated && (
              <span className={`absolute inset-0 rounded-full ${bgColor} opacity-40 animate-ping`} />
            )}
          </div>

          {/* Label below — clamp to stay inside card on edges */}
          <div
  className={`tl-label text-center ${animated ? '' : 'opacity-0'}`}
  style={{
    position:          'absolute',
    top:               '24px',
    width:             '100px',
    left:              '-50px',    // ← exactly -width/2, always perfectly centered
    animationDelay:    `${0.6 + i * 0.18}s`,
    animationFillMode: 'both',
  }}
>
  <p className="text-xs font-semibold text-gray-700 mt-2">{period}-Day</p>
  {isSkipped ? (
    <p className="text-xs font-medium mt-0.5 text-gray-400 italic">Skipped</p>
  ) : (
    <>
      <p className="text-xs text-gray-400 mt-0.5">{fmt(date)}</p>
      <p className={`text-xs font-medium mt-0.5 ${labelColor}`}>
        {status.submitted}/{status.total} submitted
      </p>
    </>
  )}
</div>
        </div>
      )
    })}
  </div>
</div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-gray-50 text-xs text-gray-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-green-500 inline-block" />All submitted
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block" />Due / Overdue
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-gray-300 inline-block" />Upcoming
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-gray-200 inline-block" />Skipped
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
            Today · Day {todayDays}
            {todayDays < 0 ? ' (before joining)' : todayDays > totalDays ? ' (past 180 days)' : ''}
          </span>
        </div>
      </div>
    </>
  )
}