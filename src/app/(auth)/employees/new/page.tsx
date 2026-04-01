import EmployeeForm from '@/components/employees/EmployeeForm'

export default function NewEmployeePage() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Add New Employee</h1>
        <p className="text-gray-500 text-sm mt-1">Fill in the details to register a new employee and set up evaluation reminders.</p>
      </div>
      <EmployeeForm />
    </div>
  )
}