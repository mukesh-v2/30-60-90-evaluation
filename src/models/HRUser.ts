import mongoose, { Schema, Document, Model } from 'mongoose'

export type UserRole = 'superadmin' | 'hr'

export interface IHRUserDoc extends Document {
  name: string
  email: string
  password: string
  role: UserRole
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

const HRUserSchema = new Schema<IHRUserDoc>(
  {
    name:     { type: String, required: true, trim: true },
    email:    { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role:     { type: String, enum: ['superadmin', 'hr'], default: 'hr' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
)

const HRUser: Model<IHRUserDoc> =
  mongoose.models.HRUser || mongoose.model<IHRUserDoc>('HRUser', HRUserSchema)

export default HRUser