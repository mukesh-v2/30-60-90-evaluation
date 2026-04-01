import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import connectToDatabase from '@/lib/db/mongoose'
import HRUser from '@/models/HRUser'
import UserManagementPanel from '@/components/users/UserManagementPanel'

export default async function UsersPage() {
  const session = await getServerSession(authOptions)

  // Only superadmin can access this page
  if (!session || (session.user as any).role !== 'superadmin') {
    redirect('/dashboard')
  }

  await connectToDatabase()
  const users = await HRUser.find({}).select('-password').sort({ createdAt: -1 }).lean()

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
        <p className="text-gray-500 text-sm mt-1">
          Create and manage HR login credentials. Only superadmins can access this page.
        </p>
      </div>
      <UserManagementPanel users={JSON.parse(JSON.stringify(users))} />
    </div>
  )
}