import { differenceInDays, startOfDay, addDays, format } from 'date-fns'
import { REMINDER_DAYS } from './constants'

export function calculateDaysSinceJoining(joiningDate: Date | string): number {
  const joining = startOfDay(new Date(joiningDate))
  const today = startOfDay(new Date())
  return differenceInDays(today, joining)
}

export function getEvaluationPeriodForDay(day: number): 30 | 60 | 90 | 180 | null {
  if (REMINDER_DAYS[30].includes(day)) return 30
  if (REMINDER_DAYS[60].includes(day)) return 60
  if (REMINDER_DAYS[90].includes(day)) return 90
  if (REMINDER_DAYS[180].includes(day)) return 180
  return null
}

export function isReminderDay(daysSinceJoining: number): boolean {
  const all = [...REMINDER_DAYS[30], ...REMINDER_DAYS[60], ...REMINDER_DAYS[90], ...REMINDER_DAYS[180]]
  return all.includes(daysSinceJoining)
}

export function formatDate(date: Date | string): string {
  return format(new Date(date), 'dd MMM yyyy')
}

export function getExpectedEvaluationDate(joiningDate: Date | string, period: 30 | 60 | 90 | 180): Date {
  return addDays(new Date(joiningDate), period)
}

export function getNextReminderDay(joiningDate: Date | string): { day: number; date: Date } | null {
  const daysSince = calculateDaysSinceJoining(joiningDate)
  const all = [...REMINDER_DAYS[30], ...REMINDER_DAYS[60], ...REMINDER_DAYS[90], ...REMINDER_DAYS[180]].sort((a, b) => a - b)
  const next = all.find(d => d > daysSince)
  if (!next) return null
  return { day: next, date: addDays(new Date(joiningDate), next) }
}