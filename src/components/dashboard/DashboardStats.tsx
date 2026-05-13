// FULL REPLACEMENT of src/components/dashboard/DashboardStats.tsx

interface Props {
  totalEmployees:  number
  activeEmployees: number
  overdueCount30:  number
  overdueCount60:  number
  overdueCount90:  number
  awaitingApproval: number
}

export default function DashboardStats({
  totalEmployees,
  activeEmployees,
  overdueCount30,
  overdueCount60,
  overdueCount90,
  awaitingApproval,
}: Props) {
  const totalOverdue = overdueCount30 + overdueCount60 + overdueCount90

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

      {/* Total Employees */}
      <div className="card">
        <div className="w-10 h-10 rounded-lg flex items-center justify-center text-xl mb-3 bg-blue-50 text-blue-700">
          👥
        </div>
        <p className="text-2xl font-bold text-gray-900">{totalEmployees}</p>
        <p className="text-sm text-gray-500 mt-1">Total Employees</p>
      </div>

      {/* Active Employees */}
      <div className="card">
        <div className="w-10 h-10 rounded-lg flex items-center justify-center text-xl mb-3 bg-green-50 text-green-700">
          🟢
        </div>
        <p className="text-2xl font-bold text-gray-900">{activeEmployees}</p>
        <p className="text-sm text-gray-500 mt-1">Active Employees</p>
      </div>

      {/* Pending (Overdue) Evaluations */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center text-xl bg-yellow-50 text-yellow-700">
            ⏳
          </div>
          <span className={`text-2xl font-bold ${totalOverdue > 0 ? 'text-red-600' : 'text-gray-900'}`}>
            {totalOverdue}
          </span>
        </div>
        <p className="text-sm text-gray-500 mb-3">Pending Evaluations (Overdue)</p>
        <div className="flex gap-2 flex-wrap">
          {[
            { label: '30 Days', count: overdueCount30, bg: 'bg-blue-100',   text: 'text-blue-700'   },
            { label: '60 Days', count: overdueCount60, bg: 'bg-teal-100',   text: 'text-teal-700'   },
            { label: '90 Days', count: overdueCount90, bg: 'bg-green-100',  text: 'text-green-700'  },
          ].map(({ label, count, bg, text }) => (
            <div key={label} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${bg}`}>
              <span className={`text-xs font-semibold ${text}`}>{label}</span>
              <span className={`text-xs font-bold ${count > 0 ? 'text-red-600' : text}`}>{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Awaiting Approval */}
      <div className="card">
        <div className="w-10 h-10 rounded-lg flex items-center justify-center text-xl mb-3 bg-orange-50 text-orange-700">
          🔔
        </div>
        <p className={`text-2xl font-bold ${awaitingApproval > 0 ? 'text-orange-600' : 'text-gray-900'}`}>
          {awaitingApproval}
        </p>
        <p className="text-sm text-gray-500 mt-1">Awaiting Approval</p>
      </div>

    </div>
  )
}