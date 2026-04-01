import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import connectToDatabase from '@/lib/db/mongoose'
import HRUser from '@/models/HRUser'
import bcrypt from 'bcryptjs'

// Only superadmin can manage users
async function requireSuperAdmin() {
  const session = await getServerSession(authOptions)
  if (!session) return null
  if ((session.user as any).role !== 'superadmin') return null
  return session
}

export async function GET() {
  const session = await requireSuperAdmin()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  await connectToDatabase()
  const users = await HRUser.find({}).select('-password').sort({ createdAt: -1 }).lean()
  return NextResponse.json({ users })
}

export async function POST(req: NextRequest) {
  const session = await requireSuperAdmin()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  await connectToDatabase()
  const { name, email, password, role } = await req.json()

  if (!name || !email || !password) {
    return NextResponse.json({ error: 'Name, email and password are required' }, { status: 400 })
  }

  const existing = await HRUser.findOne({ email: email.toLowerCase() })
  if (existing) {
    return NextResponse.json({ error: 'Email already in use' }, { status: 409 })
  }

  const hashed = await bcrypt.hash(password, 12)
  const user = await HRUser.create({
    name, email: email.toLowerCase(), password: hashed,
    role: role || 'hr', isActive: true,
  })

  const { password: _, ...safeUser } = user.toObject()
  return NextResponse.json({ user: safeUser }, { status: 201 })
}