import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import EmailLog from '@/models/EmailLog'
import { calculateDaysSinceJoining, getEvaluationPeriodForDay } from '@/lib/utils/dateUtils'
import { sendEvaluationMail } from '@/lib/email/sendEvaluationMail'
import { sendCheckInEmail } from '@/lib/email/sendCheckInEmail'

const CHECK_IN_DAY_MAP: Record<number, 30 | 60 | 90 | 180> = {
  25:  30,
  55:  60,
  85:  90,
  160: 180,
}

const isCheckInDayTrigger = (n: number): n is 25 | 55 | 85 | 160 =>
  n === 25 || n === 55 || n === 85 || n === 160

export async function runEvaluationScheduler(): Promise<void> {
  console.log(`\n[${new Date().toISOString()}] ▶ Running evaluation scheduler...`)

  await connectToDatabase()
  const employees = await Employee.find({ exited: { $ne: true } })

  let emailsSent    = 0
  let emailsSkipped = 0
  let emailsFailed  = 0

  for (const employee of employees) {                                    // ← loop opens here
    const daysSinceJoining = calculateDaysSinceJoining(employee.joiningDate)
    const period           = getEvaluationPeriodForDay(daysSinceJoining)

    // ── Evaluator email flow (day 30 / 60 / 90 / 180) ───────────────────
    if (period && !employee.skippedPeriods?.includes(period)) {          // ← if, not continue
      console.log(`  → ${employee.name} | Day ${daysSinceJoining} | Period: ${period}-day`)

      for (const evaluator of employee.evaluators) {

        const submitted = await Evaluation.findOne({
          employeeId: employee._id, evaluatorEmail: evaluator.email, period, status: 'submitted',
        })
        if (submitted) {
          console.log(`    [SKIP] ${evaluator.email} — already submitted ${period}-day eval`)
          emailsSkipped++
          continue
        }

        const approved = await Evaluation.findOne({
          employeeId: employee._id, evaluatorEmail: evaluator.email, period, status: 'approved',
        })
        if (approved) {
          console.log(`    [SKIP] ${evaluator.email} — already approved ${period}-day eval`)
          emailsSkipped++
          continue
        }

        const tokenMap: Record<number, string> = {
          30:  evaluator.token30,
          60:  evaluator.token60,
          90:  evaluator.token90,
          180: evaluator.token180,
        }
        const token = tokenMap[period]
        if (!token) {
          console.error(`    [ERROR] No token for ${evaluator.email} period ${period}`)
          emailsFailed++
          continue
        }

        const alreadySent = await EmailLog.findOne({           // ← top-level import, no dynamic import
          employeeId:     employee._id.toString(),
          emailType:      'evaluator',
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
          if (sent) { emailsSent++ }
          else {
            console.error(`    [FAIL] sendEvaluationMail returned false for ${evaluator.email}`)
            emailsFailed++
          }
        } catch (err) {
          console.error(`    [ERROR] Exception sending to ${evaluator.email}:`, err)
          emailsFailed++
        }
      }
    }                                                                    // ← closes if (period)

    // ── Employee check-in flow (day 25 / 55 / 85) ─────────────────
    if (isCheckInDayTrigger(daysSinceJoining) && employee.employeeEmail) {
    const checkInPeriod = CHECK_IN_DAY_MAP[daysSinceJoining]            // ← inside loop, after if block

    if (checkInPeriod && employee.employeeEmail && !employee.skippedPeriods?.includes(checkInPeriod)) {
  const checkInAlreadySent = await EmailLog.findOne({
    employeeId:    employee._id.toString(),
    emailType:     'employee-checkin',
    employeeEmail: employee.employeeEmail,
    period:        checkInPeriod,
    dayTrigger:    daysSinceJoining,
  })
  if (checkInAlreadySent) {
    console.log(`    [SKIP] Check-in already sent to ${employee.employeeEmail} day ${daysSinceJoining}`)
    emailsSkipped++
    continue
  }                        // ← only closes if(checkInAlreadySent)

  try {
    await sendCheckInEmail({
      employeeName:  employee.name,
      employeeEmail: employee.employeeEmail,
      period:        checkInPeriod,
      dayTrigger:    daysSinceJoining,
    })

    await EmailLog.create({
      employeeId:    employee._id,
      emailType:     'employee-checkin',
      employeeEmail: employee.employeeEmail,
      period:        checkInPeriod,
      dayTrigger:    daysSinceJoining,
      sentAt:        new Date(),
      status:        'sent',
    })

    console.log(`    [SENT] Check-in email → ${employee.employeeEmail} (Day ${daysSinceJoining}, ${checkInPeriod}-day)`)
    emailsSent++
  } catch (err) {
    console.error(`    [ERROR] Check-in email failed for ${employee.employeeEmail}:`, err)
    emailsFailed++
  }
}   
  }                                                                      // ← loop closes here

  console.log(
    `[${new Date().toISOString()}] Done. Sent: ${emailsSent} | Skipped: ${emailsSkipped} | Failed: ${emailsFailed}\n`
  )
}
}