export type EmployeeFeedbackKey180 =
  | 'timelyFeedback'
  | 'clearAndSpecific'
  | 'clearExpectations'
  | 'approachable'
  | 'recognisesGrowth'

export const EMPLOYEE_FEEDBACK_180_QUESTIONS: { key: EmployeeFeedbackKey180; question: string }[] = [
  {
    key:      'timelyFeedback',
    question: 'My evaluator gives me timely feedback on my work, not only at review time.',
  },
  {
    key:      'clearAndSpecific',
    question: 'The feedback I receive is clear, specific and helps me improve.',
  },
  {
    key:      'clearExpectations',
    question: 'My evaluator sets clear expectations about what my role requires.',
  },
  {
    key:      'approachable',
    question: 'My evaluator is approachable and available when I need guidance or support.',
  },
  {
    key:      'recognisesGrowth',
    question: 'My evaluator recognises good work and supports my learning and growth.',
  },
]

// Shared 1-4 frequency scale, reused by the rating control and any display of the answers
export const EMPLOYEE_FEEDBACK_180_SCALE: { value: string; label: string; color: string; score: number }[] = [
  { value: '1', label: 'Rarely',        color: 'red',    score: 1 },
  { value: '2', label: 'Sometimes',     color: 'orange', score: 2 },
  { value: '3', label: 'Usually',       color: 'blue',   score: 3 },
  { value: '4', label: 'Almost Always', color: 'green',  score: 4 },
]

export function employeeFeedback180ScaleLabel(score: number): string {
  return EMPLOYEE_FEEDBACK_180_SCALE.find(s => s.score === score)?.label ?? String(score)
}
