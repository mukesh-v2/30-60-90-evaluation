import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import { notFound } from 'next/navigation'
import EditEmployeeForm from '@/components/employees/EditEmployeeForm'
import Link from 'next/link'

export default async function EditEmployeePage({
  params,
}: {
  params: Promise<{ employeeId: string }>   // ← typed as Promise
}) {
  const { employeeId } = await params        // ← awaited first

  await connectToDatabase()
  const employee = await Employee.findById(employeeId).lean()
  if (!employee) notFound()

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Edit Employee</h1>
          <p className="text-gray-500 text-sm mt-1">
            Update leaves, late marks, evaluation dates and other editable fields.
          </p>
        </div>
        <Link href={`/employees/${employeeId}`} className="btn-secondary text-sm">← Back</Link>
      </div>
      <EditEmployeeForm employee={JSON.parse(JSON.stringify(employee))} />
    </div>
  )
}