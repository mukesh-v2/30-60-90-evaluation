import { NextRequest, NextResponse } from 'next/server'
import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import { sendCheckInEmail } from '@/lib/email/sendCheckInEmail'

const CHECK_IN_DAY_MAP: Record<number, 30 | 60 | 90 | 180> = {
  25:  30,
  55:  60,
  85:  90,
  160: 180,
}

// POST /api/test/checkin-email
export async function POST(req: NextRequest) {
  // Block in production
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not available in production' }, { status: 403 })
  }

  const { employeeId, overrideDaysTrigger } = await req.json()

  if (!employeeId || !overrideDaysTrigger) {
    return NextResponse.json(
      { error: 'employeeId and overrideDaysTrigger are required' },
      { status: 400 }
    )
  }

  const checkInPeriod = CHECK_IN_DAY_MAP[overrideDaysTrigger]
  if (!checkInPeriod) {
    return NextResponse.json(
      { error: `overrideDaysTrigger must be 25, 55, 85, or 160. Got: ${overrideDaysTrigger}` },
      { status: 400 }
    )
  }

  await connectToDatabase()
  const employee = await Employee.findById(employeeId)

  if (!employee) {
    return NextResponse.json({ error: 'Employee not found' }, { status: 404 })
  }

  if (!employee.employeeEmail) {
    return NextResponse.json(
      { error: `Employee has no employeeEmail field` },
      { status: 400 }
    )
  }

  await sendCheckInEmail({
    employeeName:  employee.name,
    employeeEmail: employee.employeeEmail,
    period:        checkInPeriod,
    dayTrigger:    overrideDaysTrigger,
  })

  return NextResponse.json({
    success:       true,
    emailSentTo:   employee.employeeEmail,
    employeeName:  employee.name,
    dayTrigger:    overrideDaysTrigger,
    period:        checkInPeriod,
  })
}