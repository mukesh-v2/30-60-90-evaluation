import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IEmailLogDoc extends Document {
  employeeId:     mongoose.Types.ObjectId
  emailType:      'evaluator' | 'employee-checkin'   // ← NEW
  evaluatorEmail?: string                             // ← now optional
  employeeEmail?:  string                             // ← NEW
  period:         30 | 60 | 90 | 180
  dayTrigger:     number
  sentAt:         Date
  status:         'sent' | 'failed'
  errorMessage?:  string
}

const EmailLogSchema = new Schema<IEmailLogDoc>({
  employeeId:     { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
  emailType:      { type: String, enum: ['evaluator', 'employee-checkin'], default: 'evaluator' }, // ← NEW
  evaluatorEmail: { type: String, lowercase: true },   // ← removed required:true
  employeeEmail:  { type: String, lowercase: true },   // ← NEW
  period:         { type: Number, enum: [30, 60, 90, 180], required: true },
  dayTrigger:     { type: Number, required: true },
  sentAt:         { type: Date, required: true, default: Date.now },
  status:         { type: String, enum: ['sent', 'failed'], required: true },
  errorMessage:   { type: String },
})

// Prevents duplicate sends for the same trigger
EmailLogSchema.index(
  { employeeId: 1, emailType: 1, evaluatorEmail: 1, period: 1, dayTrigger: 1 },
  { unique: true, sparse: true }
)

const EmailLog: Model<IEmailLogDoc> =
  mongoose.models.EmailLog || mongoose.model<IEmailLogDoc>('EmailLog', EmailLogSchema)

export default EmailLog