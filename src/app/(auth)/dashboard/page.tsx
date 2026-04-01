import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import DashboardStats from '@/components/dashboard/DashboardStats'
import EmployeeTable from '@/components/employees/EmployeeTable'
import Link from 'next/link'
import { calculateDaysSinceJoining } from '@/lib/utils/dateUtils'
import RepairButton from '@/components/dashboard/RepairButton'

export default async function DashboardPage() {
  await connectToDatabase()

  const employees  = await Employee.find({}).sort({ createdAt: -1 }).lean()
  const evaluations = await Evaluation.find({}).lean()

  const totalEmployees  = employees.length
  const totalEvals      = evaluations.length
  const submittedEvals  = evaluations.filter(e => e.status === 'submitted').length
  const pendingEvals    = totalEvals - submittedEvals

  const activeEmployees = employees.filter(emp => {
    const days = calculateDaysSinceJoining(emp.joiningDate)
    return days <= 90
  }).length

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Overview of employee evaluations</p>
        </div>
        <Link href="/employees/new" className="btn-primary">+ Add Employee</Link>
      </div>

      <DashboardStats
        totalEmployees={totalEmployees}
        activeEmployees={activeEmployees}
        pendingEvals={pendingEvals}
        submittedEvals={submittedEvals}
      />

      <div className="mt-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Employees</h2>
        <EmployeeTable employees={JSON.parse(JSON.stringify(employees))} evaluations={JSON.parse(JSON.stringify(evaluations))} />
      </div>
    </div>
  )
}