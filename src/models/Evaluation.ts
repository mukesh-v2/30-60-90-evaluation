import mongoose, { Schema, Document, Model } from 'mongoose'

export type Rating30_60 = 'below_average' | 'needs_improvement' | 'meets_expectation' | 'exceeds_expectation'
export type Rating90    = 'BA' | 'ME' | 'BE' | 'EE'
export type Decision90  = 'continue_probation' | 'discontinue_services'

export interface IParameterScore {
  parameter: string
  rating:    string
  remark:    string
}

// 180-day only — the Approver's recommendation, independent of the final HR decision
export type ApproverRecommendation180 =
  | 'confirm_on_roll'
  | 'extend'
  | 'pip'
  | 'discontinue'
  | 'leaves_to_be_started'

export interface IApprovalAdditionalResponses180 {
  recommendation: ApproverRecommendation180
  // Required when recommendation === 'extend'
  extensionReason?: string
}

// NEW — one entry per approver who has approved
export interface IApprovalEntry {
  approverName:     string
  approverEmail:    string
  approverComments: string
  approvedAt:       Date
  // 180-day only — the Approver's recommendation (see IApprovalAdditionalResponses180)
  additionalResponses?: Record<string, any>
}

export interface IWrittenTest {
  score:       number
  maxScore?:   number
  filePath:    string
  fileName:    string
  uploadedAt:  Date
}

// 180-day only — each guardrail parameter is ticked (pass) or crossed (fail);
// a cross requires a written justification.
export interface IGuardrailItem180 {
  status:         'tick' | 'cross'
  justification?: string
}

export interface IGuardrailCheck180 {
  integrity:        IGuardrailItem180
  safety:           IGuardrailItem180
  compliance:       IGuardrailItem180
  workplaceConduct: IGuardrailItem180
}

// 180-day only — evaluator-submitted growth and support notes
export interface IDevelopmentNotes180 {
  keyStrengths:     string
  developmentAreas: string
  supportTraining:  string
}

// 180-day only — the employee rates their EVALUATOR (not the other way around),
// 5 questions on a 1-4 frequency scale, plus one optional free-text question.
export interface IEmployeeFeedback180 {
  timelyFeedback:     number // Q1: timely feedback, not only at review time
  clearAndSpecific:   number // Q2: feedback is clear, specific, helps improve
  clearExpectations:  number // Q3: sets clear expectations about the role
  approachable:       number // Q4: approachable/available for guidance
  recognisesGrowth:   number // Q5: recognises good work, supports learning/growth
  supportSuggestion?: string // optional: one thing the evaluator could do better
}

export interface IEvaluationDoc extends Document {
  employeeId:     mongoose.Types.ObjectId
  evaluatorEmail: string
  period:         30 | 60 | 90 | 180
  reviewDate:     Date
  scores:         IParameterScore[]
  decision?:      Decision90
  status:            'pending' | 'submitted' | 'approved'
  // Legacy flat fields — kept for backward compat, do NOT remove
  approverEmail?:    string
  approverComments?: string
  approvedAt?:       Date
  // NEW — array of approvals
  approvals:         IApprovalEntry[]
  // 180-day only
  writtenTest?:        IWrittenTest
  guardrail180?:        IGuardrailCheck180
  developmentNotes180?: IDevelopmentNotes180
  submittedAt?:   Date
  employeeFeedbackToken?:       string
  employeeFeedback?:            string
  // 180-day only — structured version of employeeFeedback (rating the evaluator)
  employeeFeedback180?:         IEmployeeFeedback180
  employeeFeedbackSubmittedAt?: Date
  createdAt:      Date
  updatedAt:      Date
}

const ParameterScoreSchema = new Schema<IParameterScore>({
  parameter: { type: String, required: true },
  rating:    { type: String, required: true },
  remark:    { type: String, default: '', required: true },
}, { _id: false })

// NEW sub-schema
const ApprovalEntrySchema = new Schema<IApprovalEntry>({
  approverName:     { type: String, default: '' },
  approverEmail:    { type: String, required: true, lowercase: true, trim: true },
  approverComments: { type: String, default: '' },
  approvedAt:       { type: Date,   required: true },
  additionalResponses: { type: Schema.Types.Mixed },
}, { _id: false })

// 180-day only
const WrittenTestSchema = new Schema<IWrittenTest>({
  score:      { type: Number, required: true },
  maxScore:   { type: Number },
  filePath:   { type: String, required: true },
  fileName:   { type: String, required: true },
  uploadedAt: { type: Date,   required: true },
}, { _id: false })

const GuardrailItem180Schema = new Schema<IGuardrailItem180>({
  status:         { type: String, enum: ['tick', 'cross'], required: true },
  justification:  { type: String, default: '' },
}, { _id: false })

const GuardrailCheck180Schema = new Schema<IGuardrailCheck180>({
  integrity:        { type: GuardrailItem180Schema, required: true },
  safety:           { type: GuardrailItem180Schema, required: true },
  compliance:       { type: GuardrailItem180Schema, required: true },
  workplaceConduct: { type: GuardrailItem180Schema, required: true },
}, { _id: false })

const DevelopmentNotes180Schema = new Schema<IDevelopmentNotes180>({
  keyStrengths:     { type: String, default: '' },
  developmentAreas: { type: String, default: '' },
  supportTraining:  { type: String, default: '' },
}, { _id: false })

const EmployeeFeedback180Schema = new Schema<IEmployeeFeedback180>({
  timelyFeedback:     { type: Number, required: true, min: 1, max: 4 },
  clearAndSpecific:   { type: Number, required: true, min: 1, max: 4 },
  clearExpectations:  { type: Number, required: true, min: 1, max: 4 },
  approachable:       { type: Number, required: true, min: 1, max: 4 },
  recognisesGrowth:   { type: Number, required: true, min: 1, max: 4 },
  supportSuggestion:  { type: String, default: '' },
}, { _id: false })

const EvaluationSchema = new Schema<IEvaluationDoc>(
  {
    employeeId:     { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    evaluatorEmail: { type: String, required: true, lowercase: true, trim: true },
    period:         { type: Number, enum: [30, 60, 90, 180], required: true },
    reviewDate:     { type: Date },
    scores:         { type: [ParameterScoreSchema], default: [] },
    decision:       { type: String, enum: ['continue_probation', 'discontinue_services', null] },
    status:         { type: String, enum: ['pending', 'submitted', 'approved'], default: 'pending' },
    submittedAt:    { type: Date },
    // Legacy flat fields — preserved for existing data, not written to going forward
    approverEmail:    { type: String, lowercase: true, trim: true },
    approverComments: { type: String, default: '' },
    approvedAt:       { type: Date },
    // NEW
    approvals:        { type: [ApprovalEntrySchema], default: [] },
    // 180-day only
    writtenTest:         { type: WrittenTestSchema },
    guardrail180:        { type: GuardrailCheck180Schema },
    developmentNotes180: { type: DevelopmentNotes180Schema },
    employeeFeedbackToken:       { type: String },
    employeeFeedback:            { type: String },
    employeeFeedback180:         { type: EmployeeFeedback180Schema },
    employeeFeedbackSubmittedAt: { type: Date },
  },
  { timestamps: true }
)

const Evaluation: Model<IEvaluationDoc> =
  mongoose.models.Evaluation
    ? (mongoose.models.Evaluation as Model<IEvaluationDoc>)
    : mongoose.model<IEvaluationDoc>('Evaluation', EvaluationSchema)

export default Evaluation