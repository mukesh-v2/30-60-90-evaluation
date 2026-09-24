import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'
import EmailLog from '@/models/EmailLog'
import { generateReminder30Template } from '@/lib/email/templates/reminder30'
import { generateReminder60Template } from '@/lib/email/templates/reminder60'
import { generateReminder90Template } from '@/lib/email/templates/reminder90'
import { generateReminder180Template } from '@/lib/email/templates/reminder180'
import { formatDate } from '@/lib/utils/dateUtils'
import { resolveCc, FROM_ADDRESS, createTransporter } from '@/lib/email/transporter'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ employeeId: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { employeeId } = await params

  try {
    await connectToDatabase()

    const { evaluatorEmail, evaluatorToken, period, evaluatorName } = await req.json()

    // Block send if already submitted
    const evaluation = await Evaluation.findOne({
      employeeId,
      evaluatorEmail,
      period,
    })

    if (!evaluation) {
      return NextResponse.json({ error: 'Evaluation record not found' }, { status: 404 })
    }

    if (evaluation.status === 'submitted') {
      return NextResponse.json(
        { error: 'Evaluation already submitted. Reminder not sent.' },
        { status: 400 }
      )
    }

    const employee = await Employee.findById(employeeId).lean()
    if (!employee) return NextResponse.json({ error: 'Employee not found' }, { status: 404 })

    const evaluationLink = `${process.env.APP_BASE_URL}/evaluate/${evaluatorToken}`

    const templateData = {
      evaluatorName,
      employeeName:  employee.name,
      employeeCode:  employee.employeeCode,
      department:    employee.department,
      joiningDate:   formatDate(employee.joiningDate),
      evaluationLink,
      dayTrigger:    0,       // 0 = manual trigger
      isFinalReminder: false,
    }

    const templateMap = {
      30:  generateReminder30Template,
      60:  generateReminder60Template,
      90:  generateReminder90Template,
      180: generateReminder180Template,
    }

    if (employee.exited) {
  return NextResponse.json(
    { error: 'Cannot send reminders for an exited employee.' },
    { status: 400 }
  )
}

    const { subject, html } = templateMap[period as 30 | 60 | 90 | 180](templateData)

    // Prefix subject to indicate manual send
    const manualSubject = `${subject.replace(/^\[.*?\] /, '')}`

    const transporter = createTransporter()
    await transporter.sendMail({
      from: FROM_ADDRESS, 
      to: evaluatorEmail,
      cc: resolveCc(period),
      // ← uses EMAIL_CC, plus EMAIL_CC_180 for 180-day mails
      subject: manualSubject,
      html,
    })

    // Log the manual send (dayTrigger = 0 means manual)
    await EmailLog.create({
      employeeId,
      evaluatorEmail,
      period,
      dayTrigger: 0,
      sentAt: new Date(),
      status: 'sent',
    }).catch(() => {
      // If duplicate log exists, ignore — manual sends can repeat
    })

    return NextResponse.json({ message: `Reminder sent to ${evaluatorEmail}` })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to send email' }, { status: 500 })
  }
}