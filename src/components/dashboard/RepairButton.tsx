'use client'
import { useState } from 'react'

export default function RepairButton() {
  const [result, setResult] = useState('')
  const [loading, setLoading] = useState(false)

  const handleRepair = async () => {
    setLoading(true)
    const res  = await fetch('/api/admin/repair-evaluations', { method: 'POST' })
    const data = await res.json()
    setResult(data.message || data.error)
    setLoading(false)
  }

  return (
    <div className="card border-orange-200 bg-orange-50 mt-4">
      <p className="text-sm font-medium text-orange-700 mb-2">
        🔧 One-time Repair — Run if evaluation links return 404
      </p>
      <div className="flex items-center gap-3">
        <button onClick={handleRepair} disabled={loading}
          className="bg-orange-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-orange-600 disabled:opacity-50">
          {loading ? 'Repairing...' : 'Repair Evaluation Records'}
        </button>
        {result && <p className="text-sm text-orange-700 font-medium">{result}</p>}
      </div>
    </div>
  )
}