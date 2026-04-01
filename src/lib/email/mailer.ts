// src/lib/email/mailer.ts
import { createTransport } from 'nodemailer'

const transporter = createTransport({
  host:   process.env.SMTP_HOST,
  port:   Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

export async function verifyMailer(): Promise<boolean> {
  try {
    await transporter.verify()
    return true
  } catch (error) {
    console.error('SMTP connection failed:', error)
    return false
  }
}

export default transporter