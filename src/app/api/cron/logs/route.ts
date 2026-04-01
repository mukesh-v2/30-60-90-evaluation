import { NextRequest, NextResponse } from 'next/server'
import connectToDatabase from '@/lib/db/mongoose'
import EmailLog from '@/models/EmailLog'

export async function GET(req: NextRequest) {
  const auth = req.headers.get('authorization')
  if (auth !== `Bearer ${process.env.CRON_SECRET}`)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await connectToDatabase()
  const logs = await EmailLog.find({}).sort({ sentAt: -1 }).limit(100).lean()
  return NextResponse.json({ logs })
}

export async function DELETE(req: NextRequest) {
  const auth = req.headers.get('authorization')
  if (auth !== `Bearer ${process.env.CRON_SECRET}`)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { employeeId } = await req.json().catch(() => ({}))
  await connectToDatabase()
  const result = await EmailLog.deleteMany(employeeId ? { employeeId } : {})
  return NextResponse.json({ deleted: result.deletedCount })
}