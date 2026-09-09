import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import connectToDatabase from '@/lib/db/mongoose'
import Employee from '@/models/Employee'
import Evaluation from '@/models/Evaluation'

// One-time repair: creates missing Evaluation documents for all employees
export async function POST() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await connectToDatabase()

  const employees = await Employee.find({})
  let created = 0
  let skipped = 0

  for (const employee of employees) {
    const skippedPeriodsForEmployee = employee.skippedPeriods ?? []
    for (const ev of employee.evaluators) {
      for (const period of [30, 60, 90, 180] as const) {
        if (skippedPeriodsForEmployee.includes(period)) continue
        const tokenKey = `token${period}` as 'token30' | 'token60' | 'token90' | 'token180'
        const token = ev[tokenKey]

        // Check if already exists
        const exists = await Evaluation.findOne({ evaluatorToken: token })
        if (exists) { skipped++; continue }

        await Evaluation.create({
          employeeId:     employee._id,
          evaluatorToken: token,
          evaluatorName:  ev.name,
          evaluatorEmail: ev.email,
          period,
          status: 'pending',
        })
        created++
      }
    }
  }

  return NextResponse.json({
    message: `Repair complete. Created: ${created}, Already existed: ${skipped}`
  })
}