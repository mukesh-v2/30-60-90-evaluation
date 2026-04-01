import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import connectToDatabase from '@/lib/db/mongoose'
import HRUser from '@/models/HRUser'
import bcrypt from 'bcryptjs'

async function requireSuperAdmin() {
  const session = await getServerSession(authOptions)
  if (!session) return null
  if ((session.user as any).role !== 'superadmin') return null
  return session
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params
  const session = await requireSuperAdmin()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  await connectToDatabase()
  const body = await req.json()
  const updates: Record<string, unknown> = {}

  if (body.name)     updates.name     = body.name
  if (body.email)    updates.email    = body.email.toLowerCase()
  if (body.role)     updates.role     = body.role
  if (body.isActive !== undefined) updates.isActive = body.isActive

  // If password is being changed, hash it
  if (body.password && body.password.length >= 6) {
    updates.password = await bcrypt.hash(body.password, 12)
  }

  const user = await HRUser.findByIdAndUpdate(userId, updates, { new: true }).select('-password')
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  return NextResponse.json({ user })
}

export async function DELETE(
  _: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params
  const session = await requireSuperAdmin()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  await connectToDatabase()

  // Prevent deleting yourself
  const currentUserId = ((await getServerSession(authOptions))?.user as any)?.id
  if (userId === currentUserId) {
    return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 })
  }

  await HRUser.findByIdAndDelete(userId)
  return NextResponse.json({ message: 'User deleted' })
}