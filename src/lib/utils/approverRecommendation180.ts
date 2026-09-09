export type ApproverRecommendation180 =
  | 'confirm_on_roll'
  | 'leaves_to_be_started'
  | 'extend'
  | 'pip'
  | 'discontinue'

export const RECOMMENDATION_180_LABELS: Record<string, string> = {
  confirm_on_roll:      'Confirm on roll',
  leaves_to_be_started: 'Leaves to be Started',
  extend:               'Extend',
  pip:                  'PIP',
  discontinue:          'Discontinue',
}
