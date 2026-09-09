export const EVALUATION_PERIODS = [30, 60, 90, 180] as const

export const REMINDER_DAYS: Record<30 | 60 | 90 | 180, number[]> = {
  30:  [25, 27, 29, 30],
  60:  [55, 57, 59, 60],
  90:  [85, 87, 89, 90],
  180: [160, 165, 170, 175, 179],
}

export const ALL_REMINDER_DAYS = [25, 27, 29, 30, 55, 57, 59, 60, 85, 87, 89, 90, 160, 165, 170, 175, 179]

export const EVALUATION_CRITERIA = [
  { key: 'jobKnowledge',        label: 'Job Knowledge / Technical Skills' },
  { key: 'qualityOfWork',       label: 'Quality of Work' },
  { key: 'communicationSkills', label: 'Communication Skills' },
  { key: 'teamCollaboration',   label: 'Team Collaboration & Attitude' },
  { key: 'punctuality',         label: 'Punctuality & Attendance' },
  { key: 'initiative',          label: 'Initiative & Problem-Solving' },
  { key: 'policyAdherence',     label: 'Adherence to Company Policies' },
  { key: 'overallRating',       label: 'Overall Performance Rating' },
] as const

export const DEPARTMENTS = [
  'Accounts & Finance', 'Admin', 'Environment', 'Food',
  'Human Resources', 'Instrumentation', 'Lab Administration', 'Marketing', 'Microbiology', 'Molecular Biology', 'PT', 'Purchase', 'Quality', 'Sales', 'Sample Management Cell', 'Sampling',
]

export const SCORE_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Below Average',
  3: 'Average',
  4: 'Good',
  5: 'Excellent',
}