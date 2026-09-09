// FULL REPLACEMENT of src/app/(auth)/dashboard/page.tsx

import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import DashboardStats from '@/components/dashboard/DashboardStats'
import EmployeeTable from '@/components/employees/EmployeeTable'
import Link from 'next/link'
import RepairButton from '@/components/dashboard/RepairButton'
import { Reveal } from '@/components/motion/Reveal'

export default async function DashboardPage() {
  await connectToDatabase()

  const employees   = await Employee.find({}).sort({ createdAt: -1 }).lean()
  const evaluations = await Evaluation.find({}).lean()

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const totalEmployees  = employees.length
  const activeEmployees = employees.filter(emp => !emp.exited).length

  // For each active employee, check if the milestone is overdue and not yet submitted/approved
  const activeEmps = employees.filter(emp => !emp.exited)

  const isOverdue = (emp: typeof activeEmps[0], period: 30 | 60 | 90 | 180): boolean => {
    if (emp.skippedPeriods?.includes(period)) return false
    const joining = new Date(emp.joiningDate)
    joining.setHours(0, 0, 0, 0)
    const dueDate = new Date(joining)
    dueDate.setDate(dueDate.getDate() + period)
    if (today <= dueDate) return false // not yet due

    // Check if an evaluation exists and is past pending
    const eval_ = evaluations.find(
      e => String(e.employeeId) === String(emp._id) && e.period === period
    )
    // Overdue = no eval yet, OR eval still pending
    return !eval_ || eval_.status === 'pending'
  }

  const overdueCount30  = activeEmps.filter(emp => isOverdue(emp, 30)).length
  const overdueCount60  = activeEmps.filter(emp => isOverdue(emp, 60)).length
  const overdueCount90  = activeEmps.filter(emp => isOverdue(emp, 90)).length
  const overdueCount180 = activeEmps.filter(emp => isOverdue(emp, 180)).length

  const awaitingApproval = evaluations.filter(e => e.status === 'submitted').length

  return (
    <div>
      <Reveal className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Overview of employee evaluations</p>
        </div>
        <Link href="/employees/new" className="btn-primary">+ Add Employee</Link>
      </Reveal>

      <DashboardStats
        totalEmployees={totalEmployees}
        activeEmployees={activeEmployees}
        overdueCount30={overdueCount30}
        overdueCount60={overdueCount60}
        overdueCount90={overdueCount90}
        overdueCount180={overdueCount180}
        awaitingApproval={awaitingApproval}
      />

      <Reveal delay={0.1} className="mt-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Employees</h2>
        <EmployeeTable employees={JSON.parse(JSON.stringify(employees))} evaluations={JSON.parse(JSON.stringify(evaluations))} />
      </Reveal>
    </div>
  )
}