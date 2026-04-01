import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import EmployeeTable from '@/components/employees/EmployeeTable'
import Link from 'next/link'

export default async function EmployeesPage() {
  await connectToDatabase()
  const employees   = await Employee.find({}).sort({ createdAt: -1 }).lean()
  const evaluations = await Evaluation.find({}).lean()

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Employees</h1>
          <p className="text-gray-500 text-sm mt-1">{employees.length} total employees</p>
        </div>
        <Link href="/employees/new" className="btn-primary">+ Add Employee</Link>
      </div>
      <EmployeeTable
        employees={JSON.parse(JSON.stringify(employees))}
        evaluations={JSON.parse(JSON.stringify(evaluations))}
      />
    </div>
  )
}