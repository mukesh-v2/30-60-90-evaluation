'use client'
import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import BrandLogo from '@/components/ui/BrandLogo'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const result = await signIn('credentials', { email, password, redirect: false })
    if (result?.error) {
      setError('Invalid email or password. Please try again.')
    } else {
      router.push('/dashboard')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="max-w-md w-full mx-4">
        <div className="bg-gradient-to-br from-[#eef3fc] to-[#e8f5e6] rounded-2xl shadow-xl p-8">

          {/* Brand Header */}
          <div className="flex flex-col items-center mb-8">
            <BrandLogo size="lg" showTagline={false} />
            <p className="text-gray-400 text-sm mt-3 text-center">
              Employee&apos;s Structured Tracking and Evaluation Platform
            </p>
            <div className="w-12 h-0.5 mt-4 rounded-full" style={{ backgroundColor: '#60ae56' }} />
          </div>

          {/* Sign In Label */}
          <p className="text-center text-sm font-medium text-gray-500 mb-6 tracking-wide">
            Sign in to your account
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="form-label">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="form-input"
                placeholder="admin@envirocarelabs.com"
                required
              />
            </div>
            <div>
              <label className="form-label">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="form-input"
                placeholder="••••••••"
                required
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 text-base text-white font-semibold rounded-lg transition disabled:opacity-50"
              style={{ backgroundColor: loading ? '#1e3f7a' : '#2b57a5' }}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Footer */}
          <p className="text-center text-xs text-gray-300 mt-8">
            © 2026 Envirocare Labs. All rights reserved. &mdash; eSTEP v1.0.0
          </p>
        </div>
      </div>
    </div>
  )
}