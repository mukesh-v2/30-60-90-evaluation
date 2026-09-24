import { generateReminder30Template } from './templates/reminder30'
import { generateReminder60Template } from './templates/reminder60'
import { generateReminder90Template } from './templates/reminder90'
import { generateReminder180Template } from './templates/reminder180'
import { formatDate } from '@/lib/utils/dateUtils'
import { REMINDER_DAYS } from '@/lib/utils/constants'
import EmailLog from '@/models/EmailLog'
import { createTransporter, FROM_ADDRESS, resolveCc, LOGO_ATTACHMENT } from '@/lib/email/transporter'

interface SendMailParams {
  employeeId: string
  employeeName: string
  employeeCode: string
  department: string
  joiningDate: Date | string
  evaluatorName: string
  evaluatorEmail: string
  evaluatorToken: string
  period: 30 | 60 | 90 | 180
  dayTrigger: number
}

export async function sendEvaluationMail(params: SendMailParams): Promise<boolean> {
  const {
    employeeId, employeeName, employeeCode, department, joiningDate,
    evaluatorName, evaluatorEmail, evaluatorToken, period, dayTrigger,
  } = params

  // Skip if already sent for this exact trigger day
  const alreadySent = await EmailLog.findOne({ employeeId, evaluatorEmail, period, dayTrigger })
  if (alreadySent) {
    console.log(`[SKIP] Already sent to ${evaluatorEmail} day ${dayTrigger} (${period}-day)`)
    return false
  }

  const evaluationLink = `${process.env.APP_BASE_URL}/evaluate/${evaluatorToken}`
  const finalReminderDay = REMINDER_DAYS[period][REMINDER_DAYS[period].length - 1]
  const isFinalReminder = dayTrigger === finalReminderDay

  const templateData = {
    evaluatorName, employeeName, employeeCode, department,
    joiningDate: formatDate(joiningDate),
    evaluationLink, dayTrigger, isFinalReminder,
  }

  const templateMap = {
    30:  generateReminder30Template,
    60:  generateReminder60Template,
    90:  generateReminder90Template,
    180: generateReminder180Template,
  }

  const emailContent = templateMap[period](templateData)

  try {
   const transporter = createTransporter()
await transporter.sendMail({
  from:    FROM_ADDRESS,       // ← uses EMAIL_FROM, consistent with all other emails
  to:      evaluatorEmail,
  cc:      resolveCc(period),  // ← uses EMAIL_CC, plus EMAIL_CC_180 for 180-day mails
  subject: emailContent.subject,
  html:    emailContent.html,
  attachments: [LOGO_ATTACHMENT],
})

    await EmailLog.create({ employeeId, evaluatorEmail, period, dayTrigger, sentAt: new Date(), status: 'sent' })
    console.log(`[SENT] ${evaluatorEmail} | Day ${dayTrigger} | ${period}-day | ${employeeName}`)
    return true
  } catch (error) {
    await EmailLog.create({
      employeeId, evaluatorEmail, period, dayTrigger, sentAt: new Date(),
      status: 'failed', errorMessage: error instanceof Error ? error.message : 'Unknown error',
    })
    console.error(`[FAIL] ${evaluatorEmail}:`, error)
    return false
  }
}