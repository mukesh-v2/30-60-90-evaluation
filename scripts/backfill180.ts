import * as dotenv from 'dotenv'
import path from 'path'

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') })
dotenv.config({ path: path.resolve(process.cwd(), '.env') })

async function main() {
  const { addDays } = await import('date-fns')
  const connectToDatabase = (await import('../src/lib/db/mongoose')).default
  const Employee = (await import('../src/models/Employee')).default
  const Evaluation = (await import('../src/models/Evaluation')).default
  const { generateToken } = await import('../src/lib/utils/tokenUtils')

  await connectToDatabase()

  const employees = await Employee.find({
    exited: { $ne: true },
    $or: [{ evalDate180: { $exists: false } }, { evalDate180: null }],
  })

  console.log(`[Backfill 180] Found ${employees.length} employee(s) needing a 6-month stage.`)

  let updated = 0
  let evaluationsCreated = 0

  for (const employee of employees) {
    employee.evalDate180 = addDays(new Date(employee.joiningDate), 180)
    if (!Array.isArray(employee.skippedPeriods)) employee.skippedPeriods = []

    for (const evaluator of employee.evaluators) {
      if (!evaluator.token180) evaluator.token180 = generateToken()

      const existingEval = await Evaluation.findOne({
        employeeId:     employee._id,
        evaluatorEmail: evaluator.email,
        period:         180,
      })
      if (existingEval) continue

      await Evaluation.create({
        employeeId:     employee._id,
        evaluatorEmail: evaluator.email,
        period:         180,
        status:         'pending',
      })
      evaluationsCreated++
    }

    await employee.save()
    updated++
    console.log(`  [OK] ${employee.employeeCode} — evalDate180=${employee.evalDate180.toISOString().slice(0, 10)}`)
  }

  console.log(`[Backfill 180] Done. Employees updated: ${updated}. Evaluation docs created: ${evaluationsCreated}.`)
}

main()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('[Backfill 180] Fatal error:', err)
    process.exit(1)
  })
