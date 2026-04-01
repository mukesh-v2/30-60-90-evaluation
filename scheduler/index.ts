import * as dotenv from 'dotenv'
import path from 'path'

// These MUST run before any other module is loaded
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') })
dotenv.config({ path: path.resolve(process.cwd(), '.env') })

async function main() {
  // Dynamic imports ensure dotenv has already populated process.env
  const cron = (await import('node-cron')).default
  const { runEvaluationScheduler } = await import('../src/lib/cron/scheduler')

  console.log('[Scheduler] Employee Evaluation Scheduler started.')
  console.log('[Scheduler] Cron set to run daily at 08:00 AM IST')

  cron.schedule(
    '0 8 * * *',
    async () => {
      await runEvaluationScheduler()
    },
    {
      scheduled: true,
      timezone: 'Asia/Kolkata',
    }
  )
}

main().catch((err) => {
  console.error('[Scheduler] Fatal error:', err)
  process.exit(1)
})