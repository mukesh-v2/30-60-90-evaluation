export type ReminderDay = 25 | 27 | 29 | 30 | 55 | 57 | 59 | 60 | 85 | 87 | 89 | 90

export interface IEmailLog {
  _id?: string
  employeeId: string
  evaluatorEmail: string
  period: 30 | 60 | 90
  dayTrigger: ReminderDay
  sentAt: Date | string
  status: 'sent' | 'failed'
  errorMessage?: string
}