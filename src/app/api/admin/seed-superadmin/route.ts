import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import connectToDatabase from '@/lib/db/mongoose'
import HRUser from '@/models/HRUser'

export async function POST() {
  await connectToDatabase()

  const existing = await HRUser.findOne({ role: 'superadmin' })
  if (existing) {
    return NextResponse.json({ message: 'Superadmin already exists.' })
  }

  const hashed = await bcrypt.hash('admin@123', 12)
  await HRUser.create({
    name:     'admin',
    email:    'admin@envirocarelabs.com',
    password: hashed,
    role:     'superadmin',
    isActive: true,
  })

  return NextResponse.json({
    message: '✅ Superadmin created! Email: admin@envirocarelabs.com | Password: admin@123 — Change after login!',
  })
}