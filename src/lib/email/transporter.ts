import nodemailer from 'nodemailer'
import path from 'path'

export function createTransporter() {
  return nodemailer.createTransport({
    host:   process.env.SMTP_HOST,           // ← was EMAIL_HOST
    port:   Number(process.env.SMTP_PORT ?? 587),  // ← was EMAIL_PORT
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,           // ← was EMAIL_USER
      pass: process.env.SMTP_PASS,           // ← was EMAIL_PASS
    },
  })
}

// ← was EMAIL_FROM — now uses SMTP_FROM_NAME + SMTP_FROM_EMAIL
export const FROM_ADDRESS = `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM_EMAIL}>`

// ← EMAIL_CC is correctly named already, keep as-is
export const CC_ADDRESS = process.env.EMAIL_CC || undefined

// Extra CC for anything tied to the Six Month (180-day) evaluation, on top of CC_ADDRESS
export const CC_ADDRESS_180 = process.env.EMAIL_CC_180 || 'hr1@envirocare.co.in'

// Builds the CC list for a mail, adding CC_ADDRESS_180 when the mail concerns period 180
export function resolveCc(period?: number | null): string | undefined {
  const list = [CC_ADDRESS, period === 180 ? CC_ADDRESS_180 : undefined].filter(Boolean) as string[]
  return list.length > 0 ? list.join(', ') : undefined
}

// Logo is embedded via CID rather than hot-linked — the production host
// (estep.envirocarelabs.com) is not reachable from outside the corporate
// network, so an <img src="http://..."> logo renders blank for recipients.
export const LOGO_CID = 'envirocare-logo'
export const LOGO_ATTACHMENT = {
  filename: 'envirocare-logo.png',
  path:     path.join(process.cwd(), 'public', 'envirocare-logo.png'),
  cid:      LOGO_CID,
}

export function validateEmailConfig(): void {
  const required = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM_EMAIL']
  const missing  = required.filter(k => !process.env[k])
  if (missing.length > 0) {
    console.warn(`[Email] ⚠️ Missing env vars: ${missing.join(', ')} — emails will fail silently`)
  }
}