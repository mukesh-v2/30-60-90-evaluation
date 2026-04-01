import { NextRequest, NextResponse } from 'next/server'
import { runEvaluationScheduler } from '@/lib/cron/scheduler'

// Manual trigger endpoint — protected by secret key for testing
export async function POST(req: NextRequest) {
  const auth = req.headers.get('authorization')
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    await runEvaluationScheduler()
    return NextResponse.json({ message: 'Scheduler completed successfully' })
  } catch (error) {
    return NextResponse.json({ error: 'Scheduler failed' }, { status: 500 })
  }
}