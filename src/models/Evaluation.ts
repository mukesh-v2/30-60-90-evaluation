import mongoose, { Schema, Document, Model } from 'mongoose'

export type Rating30_60 = 'below_average' | 'needs_improvement' | 'meets_expectation' | 'exceeds_expectation'
export type Rating90    = 'BA' | 'ME' | 'BE' | 'EE'
export type Decision90  = 'continue_probation' | 'discontinue_services'

export interface IParameterScore {
  parameter: string
  rating:    string   // Rating30_60 | Rating90
  remark:    string
}

export interface IEvaluationDoc extends Document {
  employeeId:     mongoose.Types.ObjectId
  evaluatorEmail: string
  period:         30 | 60 | 90
  reviewDate:     Date
  scores:         IParameterScore[]
  decision?:      Decision90           // 90-day only
  status:            'pending' | 'submitted' | 'approved'
  approverEmail?:    string
  approverComments?: string
  submittedAt?:   Date
  approvedAt?:       Date
  employeeFeedbackToken?:       string
  employeeFeedback?:            string
  employeeFeedbackSubmittedAt?: Date
  createdAt:      Date
  updatedAt:      Date
}

const ParameterScoreSchema = new Schema<IParameterScore>({
  parameter: { type: String, required: true },
  rating:    { type: String, required: true },
  remark:    { type: String, default: '', required: true },
}, { _id: false })

const EvaluationSchema = new Schema<IEvaluationDoc>(
  {
    employeeId:     { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    evaluatorEmail: { type: String, required: true, lowercase: true, trim: true },
    period:         { type: Number, enum: [30, 60, 90], required: true },
    reviewDate:     { type: Date },
    scores:         { type: [ParameterScoreSchema], default: [] },
    decision:       { type: String, enum: ['continue_probation', 'discontinue_services', null] },
    status:          { type: String, enum: ['pending', 'submitted', 'approved'], default: 'pending' },
    submittedAt:    { type: Date },
    approverEmail:    { type: String, lowercase: true, trim: true },
    approverComments: { type: String, default: ''},
    approvedAt:       { type: Date },
    employeeFeedbackToken:       { type: String },
    employeeFeedback:            { type: String },
    employeeFeedbackSubmittedAt: { type: Date },
  },
  { timestamps: true }
)

const Evaluation: Model<IEvaluationDoc> =
  mongoose.models.Evaluation
    ? (mongoose.models.Evaluation as Model<IEvaluationDoc>)
    : mongoose.model<IEvaluationDoc>('Evaluation', EvaluationSchema)

export default Evaluation