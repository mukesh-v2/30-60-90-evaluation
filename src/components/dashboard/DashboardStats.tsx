'use client'

import { motion } from 'framer-motion'
import { RevealGroup, revealItem } from '@/components/motion/Reveal'

interface Props {
  totalEmployees:  number
  activeEmployees: number
  overdueCount30:  number
  overdueCount60:  number
  overdueCount90:  number
  overdueCount180: number
  awaitingApproval: number
}

function IconUsers() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a4 4 0 00-5-3.87M9 20H4v-2a4 4 0 015-3.87m6-4.13a4 4 0 10-8 0 4 4 0 008 0zm6 0a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

function IconPulse() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 12h4l2-7 4 14 2-7h6" />
    </svg>
  )
}

function IconClock() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="w-5 h-5">
      <circle cx="12" cy="12" r="9" strokeLinecap="round" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3.5 2" />
    </svg>
  )
}

function IconBell() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
    </svg>
  )
}

const cardBase =
  'card transition-shadow hover:shadow-md'

export default function DashboardStats({
  totalEmployees,
  activeEmployees,
  overdueCount30,
  overdueCount60,
  overdueCount90,
  overdueCount180,
  awaitingApproval,
}: Props) {
  const totalOverdue = overdueCount30 + overdueCount60 + overdueCount90 + overdueCount180

  return (
    <RevealGroup className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

      {/* Total Employees */}
      <motion.div variants={revealItem} className={cardBase}>
        <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3 bg-blue-50 text-blue-700">
          <IconUsers />
        </div>
        <p className="text-2xl font-bold text-gray-900">{totalEmployees}</p>
        <p className="text-sm text-gray-500 mt-1">Total Employees</p>
      </motion.div>

      {/* Active Employees */}
      <motion.div variants={revealItem} className={cardBase}>
        <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3 bg-green-50 text-green-700">
          <IconPulse />
        </div>
        <p className="text-2xl font-bold text-gray-900">{activeEmployees}</p>
        <p className="text-sm text-gray-500 mt-1">Active Employees</p>
      </motion.div>

      {/* Pending (Overdue) Evaluations */}
      <motion.div variants={revealItem} className={cardBase}>
        <div className="flex items-center justify-between mb-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-yellow-50 text-yellow-700">
            <IconClock />
          </div>
          <span className={`text-2xl font-bold ${totalOverdue > 0 ? 'text-red-600' : 'text-gray-900'}`}>
            {totalOverdue}
          </span>
        </div>
        <p className="text-sm text-gray-500 mb-3">Pending Evaluations (Overdue)</p>
        <div className="flex gap-2 flex-wrap">
          {[
            { label: '30 Days',  count: overdueCount30,  bg: 'bg-blue-100',   text: 'text-blue-700'   },
            { label: '60 Days',  count: overdueCount60,  bg: 'bg-teal-100',   text: 'text-teal-700'   },
            { label: '90 Days',  count: overdueCount90,  bg: 'bg-green-100',  text: 'text-green-700'  },
            { label: '180 Days', count: overdueCount180, bg: 'bg-purple-100', text: 'text-purple-700' },
          ].map(({ label, count, bg, text }) => (
            <div key={label} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${bg}`}>
              <span className={`text-xs font-semibold ${text}`}>{label}</span>
              <span className={`text-xs font-bold ${count > 0 ? 'text-red-600' : text}`}>{count}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Awaiting Approval */}
      <motion.div variants={revealItem} className={cardBase}>
        <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3 bg-orange-50 text-orange-700">
          <IconBell />
        </div>
        <p className={`text-2xl font-bold ${awaitingApproval > 0 ? 'text-orange-600' : 'text-gray-900'}`}>
          {awaitingApproval}
        </p>
        <p className="text-sm text-gray-500 mt-1">Awaiting Approval</p>
      </motion.div>

    </RevealGroup>
  )
}
