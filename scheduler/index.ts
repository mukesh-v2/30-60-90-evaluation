import * as dotenv from 'dotenv'
import path from 'path'

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') })
dotenv.config({ path: path.resolve(process.cwd(), '.env') })

async function main() {
  const cron = (await import('node-cron')).default
  const { runEvaluationScheduler } = await import('../src/lib/cron/scheduler')

  console.log('[Scheduler] Employee Evaluation Scheduler started.')
  console.log('[Scheduler] Cron set to run at 08:00, 11:00, 14:00, 17:00, 20:00 IST daily')

  // Runs at 8:00 AM, 2:00 PM, 8:00 PM IST — skips midnight–8am window
  cron.schedule(
    '0 8,11,14,17,20 * * *',
    async () => {
      await runEvaluationScheduler()
    },
    {
      scheduled: true,
      timezone: 'Asia/Kolkata',
    }
  )

  // RUN_ON_START=true in .env triggers once at startup for testing
  if (process.env.RUN_ON_START === 'true') {
    console.log('[Scheduler] RUN_ON_START=true — running immediately for test...')
    await runEvaluationScheduler()
  }
}

main().catch((err) => {
  console.error('[Scheduler] Fatal error:', err)
  process.exit(1)
})