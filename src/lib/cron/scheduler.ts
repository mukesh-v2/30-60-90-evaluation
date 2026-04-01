import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import { calculateDaysSinceJoining, getEvaluationPeriodForDay } from '@/lib/utils/dateUtils'
import { sendEvaluationMail } from '@/lib/email/sendEvaluationMail'

export async function runEvaluationScheduler(): Promise<void> {
  console.log(`\n[${new Date().toISOString()}] ▶ Running evaluation scheduler...`)

  await connectToDatabase()
  const employees = await Employee.find({ exited: { $ne: true } })

  let emailsSent = 0
  let emailsSkipped = 0

  for (const employee of employees) {
    const daysSinceJoining = calculateDaysSinceJoining(employee.joiningDate)
    const period = getEvaluationPeriodForDay(daysSinceJoining)

    if (!period) continue

    console.log(`  → ${employee.name} | Day ${daysSinceJoining} | Period: ${period}-day`)

    for (const evaluator of employee.evaluators) {
      // Skip if already submitted for this period
      const submitted = await Evaluation.findOne({
        employeeId: employee._id,
        evaluatorEmail: evaluator.email,
        period,
        status: 'submitted',
      })

      if (submitted) {
        console.log(`    ⏭ SKIP ${evaluator.email} — already submitted ${period}-day eval`)
        emailsSkipped++
        continue
      }

      const tokenMap: Record<number, string> = {
        30: evaluator.token30,
        60: evaluator.token60,
        90: evaluator.token90,
      }

      const sent = await sendEvaluationMail({
        employeeId: employee._id.toString(),
        employeeName: employee.name,
        employeeCode: employee.employeeCode,
        department: employee.department,
        joiningDate: employee.joiningDate,
        evaluatorName: evaluator.name,
        evaluatorEmail: evaluator.email,
        evaluatorToken: tokenMap[period],
        period,
        dayTrigger: daysSinceJoining,
      })

      if (sent) emailsSent++
    }
  }

  console.log(`[${new Date().toISOString()}] ✅ Done. Sent: ${emailsSent} | Skipped: ${emailsSkipped}\n`)
}