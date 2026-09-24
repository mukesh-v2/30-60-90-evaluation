'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'

interface Props {
  employeeId:   string
  employeeName: string
}

const IconTrash = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9.5 7V4a1 1 0 011-1h3a1 1 0 011 1v3M4 7h16" />
  </svg>
)

const IconSpinner = ({ className }: { className?: string }) => (
  <svg className={`animate-spin ${className}`} fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
  </svg>
)

export default function DeleteEmployeeButton({ employeeId, employeeName }: Props) {
  const router            = useRouter()
  const { data: session } = useSession()
  const isSuperAdmin      = (session?.user as any)?.role === 'superadmin'

  const [confirming, setConfirming] = useState(false)
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState('')

  if (!isSuperAdmin) return null

  const handleDelete = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/employees/${employeeId}`, { method: 'DELETE' })
      if (!res.ok) {
        const d = await res.json()
        throw new Error(d.error || 'Delete failed')
      }
      router.push('/employees')
      router.refresh()
    } catch (err: any) {
      setError(err.message)
      setLoading(false)
    }
  }

  if (confirming) {
    return (
      <div
        className="flex flex-col gap-2 p-4 rounded-xl max-w-sm"
        style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca' }}
      >
        <p className="text-sm font-semibold text-red-800">
          Permanently delete {employeeName}?
        </p>
        <p className="text-xs text-red-600">
          This removes the employee record along with all evaluations and email logs.
          This action cannot be undone.
        </p>
        {error && <p className="text-xs font-medium text-red-700">{error}</p>}
        <div className="flex gap-2 mt-1">
          <button
            onClick={handleDelete}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition disabled:opacity-60"
            style={{ backgroundColor: '#dc2626' }}
          >
            {loading
              ? <><IconSpinner className="w-3 h-3" /> Deleting...</>
              : <><IconTrash className="w-3 h-3" /> Confirm Delete</>
            }
          </button>
          <button
            onClick={() => { setConfirming(false); setError('') }}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-600 border border-gray-200 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
        </div>
      </div>
    )
  }

  return (
    <button
      onClick={() => setConfirming(true)}
      className="flex items-center justify-center h-[38px] w-[38px] rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition"
      title="Delete Employee (Super Admin only)"
    >
      <IconTrash className="w-4 h-4 flex-shrink-0" />
    </button>
  )
}
