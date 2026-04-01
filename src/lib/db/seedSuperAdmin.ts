import * as dotenv from 'dotenv'
import path from 'path'
dotenv.config({ path: path.resolve(__dirname, '../../../.env') })

import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI!)

  // Dynamic import to avoid model caching issues in script context
  const { default: HRUser } = await import('../../../src/models/HRUser')

  const existing = await HRUser.findOne({ email: 'admin@company.com' })
  if (existing) {
    console.log('Superadmin already exists.')
    await mongoose.disconnect()
    return
  }

  const hashed = await bcrypt.hash('Admin@123', 12)
  await HRUser.create({
    name:     'Super Admin',
    email:    'admin@company.com',
    password: hashed,
    role:     'superadmin',
    isActive: true,
  })

  console.log('✅ Superadmin created: admin@company.com / Admin@123')
  await mongoose.disconnect()
}

seed().catch(console.error)