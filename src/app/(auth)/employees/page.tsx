import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import EmployeeTable from '@/components/employees/EmployeeTable'
import Link from 'next/link'
import { Reveal } from '@/components/motion/Reveal'

export default async function EmployeesPage() {
  await connectToDatabase()
  const employees   = await Employee.find({}).sort({ createdAt: -1 }).lean()
  const evaluations = await Evaluation.find({}).lean()

  return (
    <div>
      <Reveal className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Employees</h1>
          <p className="text-gray-500 text-sm mt-1">{employees.length} total employees</p>
        </div>
        <div className="flex gap-3">
          <Link href="/employees/bulk-upload" className="btn-secondary">Bulk Upload</Link>
          <Link href="/employees/new" className="btn-primary">+ Add Employee</Link>
        </div>
      </Reveal>
      <Reveal delay={0.1}>
        <EmployeeTable
          employees={JSON.parse(JSON.stringify(employees))}
          evaluations={JSON.parse(JSON.stringify(evaluations))}
        />
      </Reveal>
    </div>
  )
}