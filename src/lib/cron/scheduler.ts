import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import { calculateDaysSinceJoining, getEvaluationPeriodForDay } from '@/lib/utils/dateUtils'
import { sendEvaluationMail } from '@/lib/email/sendEvaluationMail'

export async function runEvaluationScheduler(): Promise<void> {
  console.log(`\n[${new Date().toISOString()}] ▶ Running evaluation scheduler...`)

  await connectToDatabase()
  const employees = await Employee.find({ exited: { $ne: true } })

  let emailsSent    = 0
  let emailsSkipped = 0
  let emailsFailed  = 0

  for (const employee of employees) {
    const daysSinceJoining = calculateDaysSinceJoining(employee.joiningDate)
    const period           = getEvaluationPeriodForDay(daysSinceJoining)

    if (!period) continue

    console.log(`  → ${employee.name} | Day ${daysSinceJoining} | Period: ${period}-day`)

    for (const evaluator of employee.evaluators) {
      // Skip if already submitted
      const submitted = await Evaluation.findOne({
        employeeId:     employee._id,
        evaluatorEmail: evaluator.email,
        period,
        status:         'submitted',
      })
      if (submitted) {
        console.log(`    [SKIP] ${evaluator.email} — already submitted ${period}-day eval`)
        emailsSkipped++
        continue
      }

      // Skip if already approved
      const approved = await Evaluation.findOne({
        employeeId:     employee._id,
        evaluatorEmail: evaluator.email,
        period,
        status:         'approved',
      })
      if (approved) {
        console.log(`    [SKIP] ${evaluator.email} — already approved ${period}-day eval`)
        emailsSkipped++
        continue
      }

      const tokenMap: Record<number, string> = {
        30: evaluator.token30,
        60: evaluator.token60,
        90: evaluator.token90,
      }

      const token = tokenMap[period]
      if (!token) {
        console.error(`    [ERROR] No token for ${evaluator.email} period ${period}`)
        emailsFailed++
        continue
      }

      // ✅ Check EmailLog BEFORE calling sendEvaluationMail
      // so we can count it as skipped, not failed
      const { default: EmailLog } = await import('@/models/EmailLog')
      const alreadySent = await EmailLog.findOne({
        employeeId:     employee._id.toString(),
        evaluatorEmail: evaluator.email,
        period,
        dayTrigger:     daysSinceJoining,
      })
      if (alreadySent) {
        console.log(`    [SKIP] Already sent to ${evaluator.email} day ${daysSinceJoining} (${period}-day)`)
        emailsSkipped++
        continue
      }

      console.log(`    [SEND] Attempting email to ${evaluator.email}...`)

      try {
        const sent = await sendEvaluationMail({
          employeeId:     employee._id.toString(),
          employeeName:   employee.name,
          employeeCode:   employee.employeeCode,
          department:     employee.department,
          joiningDate:    employee.joiningDate,
          evaluatorName:  evaluator.name,
          evaluatorEmail: evaluator.email,
          evaluatorToken: token,
          period,
          dayTrigger:     daysSinceJoining,
        })

        if (sent) {
          emailsSent++
        } else {
          // sendEvaluationMail returns false only on actual send failure now
          console.error(`    [FAIL] sendEvaluationMail returned false for ${evaluator.email}`)
          emailsFailed++
        }
      } catch (err) {
        console.error(`    [ERROR] Exception sending to ${evaluator.email}:`, err)
        emailsFailed++
      }
    }
  }

  console.log(
    `[${new Date().toISOString()}] Done. Sent: ${emailsSent} | Skipped: ${emailsSkipped} | Failed: ${emailsFailed}\n`
  )
}