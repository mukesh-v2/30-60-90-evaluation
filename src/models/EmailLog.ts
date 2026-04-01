import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IEmailLogDoc extends Document {
  employeeId: mongoose.Types.ObjectId
  evaluatorEmail: string
  period: 30 | 60 | 90
  dayTrigger: number
  sentAt: Date
  status: 'sent' | 'failed'
  errorMessage?: string
}

const EmailLogSchema = new Schema<IEmailLogDoc>({
  employeeId:     { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
  evaluatorEmail: { type: String, required: true, lowercase: true },
  period:         { type: Number, enum: [30, 60, 90], required: true },
  dayTrigger:     { type: Number, required: true },
  sentAt:         { type: Date, required: true, default: Date.now },
  status:         { type: String, enum: ['sent', 'failed'], required: true },
  errorMessage:   { type: String },
})

// Prevents duplicate sends for the same trigger
EmailLogSchema.index(
  { employeeId: 1, evaluatorEmail: 1, period: 1, dayTrigger: 1 },
  { unique: true }
)

const EmailLog: Model<IEmailLogDoc> =
  mongoose.models.EmailLog || mongoose.model<IEmailLogDoc>('EmailLog', EmailLogSchema)

export default EmailLog