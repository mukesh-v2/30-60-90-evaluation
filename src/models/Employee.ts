import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IEvaluatorDoc {
  name: string
  email: string
  token30: string
  token60: string
  token90: string
  approvers: IApproverDoc[]
}

export interface IApproverDoc {
  name:         string
  email:        string
  approverToken: string   // single token — approver sees ALL periods
  order:         number 
}

interface IMonthlyEntry {
  month1:  number
  month2:  number
  month3:  number
  total:   number
  remark:  string
}

const MonthlyEntrySchema = new Schema<IMonthlyEntry>({
  month1: { type: Number, default: 0, min: 0 },
  month2: { type: Number, default: 0, min: 0 },
  month3: { type: Number, default: 0, min: 0 },
  total:  { type: Number, default: 0, min: 0 },
  remark: { type: String, default: '', trim: true },
}, { _id: false })

export interface IEmployeeDoc extends Document {
  employeeCode:    string
  name:            string
  department:      string
  joiningDate:     Date
  trainerName:     string
  designation:     string     // ← NEW
  sectionIncharge: string     // ← NEW
  experience:      string     // ← NEW
  buddy:           string     // ← NEW
  buddyContact:    string
  employeeEmail: string     // ← NEW
  evaluators:      IEvaluatorDoc[]
  leavesAvailed: IMonthlyEntry
  lateMarks:    IMonthlyEntry
  evalDate30:      Date
  evalDate60:      Date
  evalDate90:      Date
  hrDecision?: 'continue_probation' | 'discontinue_services' | 'exceeds_expectations'
  hrRemarks?:  string
  exited?:   boolean
  exitDate?: Date
  createdAt:       Date
  updatedAt:       Date
}

const ApproverSchema = new Schema(
  {
    name:          { type: String, required: true, trim: true },
    email:         { type: String, required: true, trim: true, lowercase: true },
    approverToken: { type: String, required: false, default: '' },
    order:         { type: Number, required: false, default: 1 },
  },
  { _id: false }   // ← important: no separate _id per approver
)

const EvaluatorSchema = new Schema(
  {
    name:      { type: String, required: true, trim: true },
    email:     { type: String, required: true, trim: true, lowercase: true },
    token30:   { type: String, required: true },
    token60:   { type: String, required: true },
    token90:   { type: String, required: true },
    approvers: { type: [ApproverSchema], default: [] },   // ← THIS IS THE MISSING LINE
  },
  { _id: true }
)

const EmployeeSchema = new Schema<IEmployeeDoc>(
  {
    employeeCode:    { type: String, required: true, unique: true, trim: true, uppercase: true },
    name:            { type: String, required: true, trim: true },
    department:      { type: String, required: true, trim: true },
    joiningDate:     { type: Date,   required: true },
    trainerName:     { type: String, required: true, trim: true },
    designation:     { type: String, trim: true, default: '' },   // ← NEW
    sectionIncharge: { type: String, trim: true, default: '' },   // ← NEW
    experience:      { type: String, trim: true, default: '' },   // ← NEW (e.g. "2 years 3 months")
    buddy:           { type: String, trim: true, default: '' },   // ← NEW
    buddyContact:    { type: String, trim: true, default: '' },
    employeeEmail: { type: String, trim: true, lowercase: true, default: '' }, // ← ADD

    evaluators: {
      type: [EvaluatorSchema],
      required: true,
      validate: {
        validator: (v: IEvaluatorDoc[]) => v.length >= 1,
        message: 'At least one evaluator is required.',
      },
    },
    leavesAvailed: { type: MonthlyEntrySchema, default: () => ({ month1: 0, month2: 0, month3: 0, total: 0, remark: '' }) },
    lateMarks:     { type: MonthlyEntrySchema, default: () => ({ month1: 0, month2: 0, month3: 0, total: 0, remark: '' }) },
    evalDate30:    { type: Date },
    evalDate60:    { type: Date },
    evalDate90:    { type: Date },
    hrDecision: {
      type:    String,
      enum:    ['continue_probation', 'discontinue_services', 'exceeds_expectations', null],
      default: null,
    },
    hrRemarks: { type: String, default: '', trim: true },
    exited:   { type: Boolean, default: false },
    exitDate: { type: Date,    default: null  },
  },
  { timestamps: true }
)

const Employee: Model<IEmployeeDoc> =
  mongoose.models.Employee || mongoose.model<IEmployeeDoc>('Employee', EmployeeSchema)

export default Employee