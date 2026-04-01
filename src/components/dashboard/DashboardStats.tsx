interface Props {
  totalEmployees: number
  activeEmployees: number
  pendingEvals: number
  submittedEvals: number
}

export default function DashboardStats({ totalEmployees, activeEmployees, pendingEvals, submittedEvals }: Props) {
  const stats = [
    { label: 'Total Employees',    value: totalEmployees,  icon: '👥', color: 'blue' },
    { label: 'Active (≤90 days)',  value: activeEmployees, icon: '🟢', color: 'green' },
    { label: 'Pending Evaluations',value: pendingEvals,    icon: '⏳', color: 'yellow' },
    { label: 'Completed Evals',    value: submittedEvals,  icon: '✅', color: 'indigo' },
  ]

  const colorMap: Record<string, string> = {
    blue:   'bg-blue-50 text-blue-700',
    green:  'bg-green-50 text-green-700',
    yellow: 'bg-yellow-50 text-yellow-700',
    indigo: 'bg-indigo-50 text-indigo-700',
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map(stat => (
        <div key={stat.label} className="card">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl mb-3 ${colorMap[stat.color]}`}>
            {stat.icon}
          </div>
          <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
          <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
        </div>
      ))}
    </div>
  )
}