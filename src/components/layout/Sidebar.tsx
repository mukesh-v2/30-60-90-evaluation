'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import BrandLogo from '@/components/ui/BrandLogo'

export default function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const isSuperAdmin = (session?.user as any)?.role === 'superadmin'

  const navItems = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/employees', label: 'Employees' },
  { href: '/mis', label: 'MIS Report' },
  ...(isSuperAdmin
    ? [{ href: '/users', label: 'User Management' }]
    : []
  ),
]

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-gradient-to-br from-[#eef3fc] to-[#e8f5e6] border-r border-gray-200 flex flex-col z-10">

      {/* Brand Header */}
      <div className="p-5 border-b border-gray-100">
        <BrandLogo size="lg" showTagline={true} />
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
              pathname.startsWith(item.href)
                ? 'text-white'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
            style={
              pathname.startsWith(item.href)
                ? { backgroundColor: '#2b57a5' }
                : {}
            }
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {/* User Info + Sign Out */}
      <div className="p-4 border-t border-gray-100">
        <div className="px-3 py-2 mb-2">
          <p className="text-xs font-medium text-gray-900 truncate">{session?.user?.name}</p>
          <p className="text-xs text-gray-400 truncate">{session?.user?.email}</p>
          <span
            className="text-xs font-semibold mt-0.5 inline-block"
            style={{ color: isSuperAdmin ? '#60ae56' : '#2b57a5' }}
          >
            {isSuperAdmin ? 'Super Admin' : 'HR'}
          </span>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 transition"
        >
          Sign Out
        </button>
      </div>
    </aside>
  )
}