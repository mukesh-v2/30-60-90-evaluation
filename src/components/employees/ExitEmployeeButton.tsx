'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'

interface Props {
  employeeId:   string
  employeeName: string
  exited:       boolean
  exitDate?:    string | null
}

const IconLogOut = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1" />
  </svg>
)

const IconRefresh = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
)

const IconSpinner = ({ className }: { className?: string }) => (
  <svg className={`animate-spin ${className}`} fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
  </svg>
)

type Mode = 'idle' | 'confirmExit' | 'confirmReactivate'

export default function ExitEmployeeButton({ employeeId, employeeName, exited, exitDate }: Props) {
  const router              = useRouter()
  const { data: session }   = useSession()
  const isSuperAdmin        = (session?.user as any)?.role === 'superadmin'

  const [mode,    setMode]    = useState<Mode>('idle')
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  const reset = () => { setMode('idle'); setError('') }

  const handlePatch = async (payload: object) => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/employees/${employeeId}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      })
      if (!res.ok) {
        const d = await res.json()
        throw new Error(d.error || 'Request failed')
      }
      reset()
      router.refresh()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // ── Exited state ────────────────────────────────────────────────
  if (exited) {
    return (
      <div className="flex flex-col gap-2">
        {/* Exited badge */}
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium"
          style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626' }}
        >
          <IconLogOut className="w-4 h-4 flex-shrink-0" />
          Exited
          {exitDate && (
            <span className="text-red-400 font-normal">
              &mdash; {new Date(exitDate).toLocaleDateString('en-IN', {
                day: '2-digit', month: 'short', year: 'numeric',
              })}
            </span>
          )}
        </div>

        {/* Reactivate — Super Admin only */}
        {isSuperAdmin && mode === 'idle' && (
          <button
            onClick={() => setMode('confirmReactivate')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium border transition"
            style={{ borderColor: '#bbf7d0', backgroundColor: '#f0fdf4', color: '#16a34a' }}
          >
            <IconRefresh className="w-4 h-4 flex-shrink-0" />
            Reactivate Employee
          </button>
        )}

        {/* Reactivate confirmation */}
        {isSuperAdmin && mode === 'confirmReactivate' && (
          <div
            className="flex flex-col gap-2 p-4 rounded-xl max-w-sm"
            style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0' }}
          >
            <p className="text-sm font-semibold text-green-800">
              Reactivate {employeeName}?
            </p>
            <p className="text-xs text-green-700">
              This will restore the employee to active status and resume automated
              evaluation emails based on their joining date.
            </p>
            {error && (
              <p className="text-xs font-medium text-red-600">{error}</p>
            )}
            <div className="flex gap-2 mt-1">
              <button
                onClick={() => handlePatch({ exited: false, exitDate: null })}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition disabled:opacity-60"
                style={{ backgroundColor: '#16a34a' }}
              >
                {loading
                  ? <><IconSpinner className="w-3 h-3" /> Saving...</>
                  : <><IconRefresh className="w-3 h-3" /> Confirm Reactivate</>
                }
              </button>
              <button
                onClick={reset}
                disabled={loading}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-600 border border-gray-200 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ── Active state ─────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-2">
      {mode === 'idle' && (
        <button
          onClick={() => setMode('confirmExit')}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-red-200 text-red-600 hover:bg-red-50 transition"
        >
          <IconLogOut className="w-4 h-4 flex-shrink-0" />
          Mark as Exited
        </button>
      )}

      {mode === 'confirmExit' && (
        <div
          className="flex flex-col gap-2 p-4 rounded-xl max-w-sm"
          style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca' }}
        >
          <p className="text-sm font-semibold text-red-800">
            Mark {employeeName} as Exited?
          </p>
          <p className="text-xs text-red-600">
            This will stop all future automated evaluation emails for this employee.
            {isSuperAdmin
              ? ' You can undo this later as Super Admin.'
              : ' Contact a Super Admin to undo this.'}
          </p>
          {error && (
            <p className="text-xs font-medium text-red-700">{error}</p>
          )}
          <div className="flex gap-2 mt-1">
            <button
              onClick={() => handlePatch({ exited: true, exitDate: new Date().toISOString() })}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition disabled:opacity-60"
              style={{ backgroundColor: '#dc2626' }}
            >
              {loading
                ? <><IconSpinner className="w-3 h-3" /> Saving...</>
                : <><IconLogOut className="w-3 h-3" /> Confirm Exit</>
              }
            </button>
            <button
              onClick={reset}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-600 border border-gray-200 hover:bg-gray-50 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}