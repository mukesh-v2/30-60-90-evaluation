export type EvaluationPeriod = 30 | 60 | 90
export type EvaluationStatus = 'pending' | 'submitted'

export interface IEvaluationScores {
  jobKnowledge: number
  qualityOfWork: number
  communicationSkills: number
  teamCollaboration: number
  punctuality: number
  initiative: number
  policyAdherence: number
  overallRating: number
}

export interface IEvaluation {
  _id?: string
  employeeId: string
  evaluatorToken: string
  evaluatorName: string
  evaluatorEmail: string
  period: EvaluationPeriod
  status: EvaluationStatus
  submittedAt?: Date | string
  scores?: IEvaluationScores
  strengths?: string
  areasForImprovement?: string
  remarks?: string
  recommendForContinuation?: boolean
  createdAt?: Date | string
  updatedAt?: Date | string
}