import BulkUploadForm from '@/components/employees/BulkUploadForm'

export default function BulkUploadPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Bulk Upload Employees</h1>
        <p className="text-gray-500 text-sm mt-1">
          Download the template, fill in one row per employee, then upload it here.
        </p>
      </div>
      <BulkUploadForm />
    </div>
  )
}
