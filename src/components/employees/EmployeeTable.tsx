'use client'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { calculateDaysSinceJoining, formatDate } from '@/lib/utils/dateUtils'
import { revealItem } from '@/components/motion/Reveal'

interface Props {
  employees:   any[]
  evaluations: any[]
}

function PeriodBadge({ status }: { status: 'submitted' | 'approved' | 'pending' | 'upcoming' | 'skipped' }) {
  // Progress reads pending (yellow) → submitted (blue, awaiting approval) → approved (green, complete) —
  // green is reserved for the actually-finished state so it doesn't look like a step back from orange.
  const styles = {
    submitted: 'bg-blue-100 text-blue-700',
    approved:  'bg-green-100 text-green-700',
    pending:   'bg-yellow-100 text-yellow-700',
    upcoming:  'bg-gray-100 text-gray-400',
    skipped:   'bg-gray-100 text-gray-400 italic',
  }
  const labels = {
    submitted: 'Submitted',
    approved:  'Approved',
    pending:   'Pending',
    upcoming:  '—',
    skipped:   'Skipped',
  }
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles[status]}`}>
      {labels[status]}
    </span>
  )
}

const IconLogOut = () => (
  <svg className="w-3 h-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1" />
  </svg>
)

const IconUsers = () => (
  <svg className="w-10 h-10 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a4 4 0 00-5-3.87M9 20H4v-2a4 4 0 015-3.87m6-4.13a4 4 0 10-8 0 4 4 0 008 0zm6 0a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
)

export default function EmployeeTable({ employees, evaluations }: Props) {
  if (employees.length === 0) {
    return (
      <div className="card text-center py-12 text-gray-400">
        <IconUsers />
        <p className="font-medium">No employees found</p>
        <p className="text-sm mt-1">Add your first employee to get started.</p>
      </div>
    )
  }

  const getStatus = (emp: any, period: number, days: number) => {
    if (emp.skippedPeriods?.includes(period)) return 'skipped'
    if (days < period - 5) return 'upcoming'
    const eval_ = evaluations.find(e => e.employeeId === emp._id && e.period === period)
    if (!eval_) return 'upcoming'
    if (eval_.status === 'approved')  return 'approved'
    if (eval_.status === 'submitted') return 'submitted'
    return 'pending'
  }

  return (
    <div className="card p-0 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-6 py-3 font-medium text-gray-600">Employee</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Department</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Joining Date</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Days</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">30-Day</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">60-Day</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">90-Day</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">180-Day</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">HR Decision</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <motion.tbody
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.035 } } }}
          >
            {employees.map(emp => {
              const days    = calculateDaysSinceJoining(emp.joiningDate)
              const isExited = emp.exited === true

              return (
                <motion.tr
                  key={emp._id}
                  variants={revealItem}
                  className={`border-b border-gray-50 transition-colors ${
                    isExited ? 'bg-red-50/60' : 'hover:bg-gray-50'
                  }`}
                >
                  {/* Employee Name + Code + Exited badge */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div>
                        <p className={`font-medium ${isExited ? 'text-red-600' : 'text-gray-900'}`}>
                          {emp.name}
                        </p>
                        <p className="text-xs text-gray-400">{emp.employeeCode}</p>
                      </div>
                      {isExited && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-600 border border-red-200">
                          <IconLogOut />
                          Exited
                          {emp.exitDate && (
                            <span className="font-normal text-red-400">
                              &nbsp;{new Date(emp.exitDate).toLocaleDateString('en-IN', {
                                day: '2-digit', month: 'short', year: 'numeric',
                              })}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className={`px-4 py-4 ${isExited ? 'text-red-400' : 'text-gray-600'}`}>
                    {emp.department}
                  </td>

                  <td className={`px-4 py-4 ${isExited ? 'text-red-400' : 'text-gray-600'}`}>
                    {formatDate(emp.joiningDate)}
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`font-semibold ${
                        isExited ? 'text-red-400' : days > 90 ? 'text-gray-400' : 'text-[#2b57a5]'
                      }`}
                    >
                      {days}
                    </span>
                  </td>

                  {/* Period badges — dimmed when exited */}
                  <td className={`px-4 py-4 text-center ${isExited ? 'opacity-45' : ''}`}>
                    <PeriodBadge status={getStatus(emp, 30, days)} />
                  </td>
                  <td className={`px-4 py-4 text-center ${isExited ? 'opacity-45' : ''}`}>
                    <PeriodBadge status={getStatus(emp, 60, days)} />
                  </td>
                  <td className={`px-4 py-4 text-center ${isExited ? 'opacity-45' : ''}`}>
                    <PeriodBadge status={getStatus(emp, 90, days)} />
                  </td>
                  <td className={`px-4 py-4 text-center ${isExited ? 'opacity-45' : ''}`}>
                    <PeriodBadge status={getStatus(emp, 180, days)} />
                  </td>

                  {/* HR Decision */}
                  <td className={`px-4 py-4 text-center ${isExited ? 'opacity-45' : ''}`}>
                    {emp.hrDecision === 'continue_probation' ? (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        Continue
                      </span>
                    ) : emp.hrDecision === 'discontinue_services' ? (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                        Discontinue
                      </span>
                    ) : (
                      <span className="text-xs text-gray-300">—</span>
                    )}
                  </td>

                  {/* View link */}
                  <td className="px-4 py-4">
                    <Link
                      href={`/employees/${emp._id}`}
                      className={`text-xs font-medium transition hover:underline ${
                        isExited ? 'text-red-400' : 'text-[#2b57a5]'
                      }`}
                    >
                      View &rarr;
                    </Link>
                  </td>
                </motion.tr>
              )
            })}
          </motion.tbody>
        </table>
      </div>
    </div>
  )
}