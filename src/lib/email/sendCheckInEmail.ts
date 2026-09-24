import fs from 'fs'
import path from 'path'
import { createTransporter, resolveCc, LOGO_ATTACHMENT } from './transporter'

interface CheckInEmailPayload {
  employeeName: string
  employeeEmail: string
  period: 30 | 60 | 90 | 180
  dayTrigger: 25 | 55 | 85 | 160
}


const CONTENT: Record<30 | 60 | 90 | 180, { subject: string; heading: string; body: string; closing: string }> = {
  30: {
    subject: 'eSTEP Check-In: 30 Day Evaluation',
    heading: 'Your 30-Day Check-In is Around the Corner',
    body: `You've almost reached your 30-day milestone — time for your first eSTEP check-in.<br/><br/>
           Take a moment to reflect on your journey so far, align on expectations, and seek feedback to
           strengthen your foundation. This is your opportunity to build clarity and confidence as you
           move forward.`,
    closing: `We're here to support your growth every step of the way.`,
  },
  60: {
    subject: 'eSTEP Check-In: 60 Day Evaluation',
    heading: 'Your 60-Day Check-In is Around the Corner',
    body: `You're now near your 60-day milestone — time for your next eSTEP evaluation.<br/><br/>
           This is a great point to assess your progress, refine your approach, and deepen collaboration.
           Use this check-in to gather feedback and continue building momentum toward your goals.`,
    closing: `Keep growing.`,
  },
  90: {
    subject: 'eSTEP Check-In: 90 Day Evaluation',
    heading: 'Your 90-Day Check-In is Around the Corner',
    body: `You've reached your 90-day milestone — your final eSTEP check-in.<br/><br/>
           Reflect on your achievements, identify key learnings, and align on the path ahead.
           This is your moment to consolidate your growth and step forward with confidence.`,
    closing: `We're excited to see your continued success.`,
  },
  // Placeholder pending the user's final 6-month check-in copy
  180: {
    subject: 'eSTEP Check-In: 6 Month Evaluation',
    heading: 'Your 6-Month Check-In is Around the Corner',
    body: `You've reached your 6-month milestone — time for your eSTEP check-in.<br/><br/>
           Reflect on your achievements, identify key learnings, and align on the path ahead.`,
    closing: `We're excited to see your continued success.`,
  },
}

export async function sendCheckInEmail(payload: CheckInEmailPayload): Promise<void> {
  const transporter = createTransporter()
  const { subject, heading, body, closing } = CONTENT[payload.period]

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0"
  bgcolor="#eef3fc"
  style="background:linear-gradient(135deg,#eef3fc 0%,#e8f5e6 100%);padding:32px 0;">
  <tr><td align="center" style="padding:0 16px;">

    <!-- Logo outside card -->
    <img src="cid:envirocare-logo" alt="Envirocare Labs" width="300" height="80"/>

    <!-- eSTEP brand title -->
    <p style="margin:8px 0 4px;font-size:26px;font-weight:bold;letter-spacing:2px;line-height:1;">
      <span style="color:#60ae56;">e</span><span style="color:#2b57a5;">STEP</span>
    </p>
    <p style="margin:0 0 20px;font-size:12px;color:#4a6fa5;letter-spacing:0.4px;">
      Employee&apos;s Structured Tracking and Evaluation Platform
    </p>

    <!-- White card -->
    <table width="600" cellpadding="0" cellspacing="0"
      style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 16px rgba(0,0,0,0.10);">

      <!-- Milestone banner -->
      <tr>
        <td style="background:linear-gradient(135deg,#2b57a5 0%,#60ae56 100%);padding:18px 40px;text-align:center;">
          <p style="margin:0;font-size:14px;font-weight:700;color:#60ae56;letter-spacing:1px;text-transform:camelcase;">
            ${payload.period}-Day Milestone Check-In
          </p>
        </td>
      </tr>

      <!-- Body -->
      <tr>
        <td style="padding:36px 40px;">
          <p style="font-size:16px;color:#1e293b;margin:0 0 20px;">
            Hi <strong>${payload.employeeName}</strong>,
          </p>

          <p style="font-size:14px;color:#374151;line-height:1.8;margin:0 0 28px;">
            ${body}
          </p>

          <!-- Milestone progress bar -->
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin:0 0 28px;">
            <tr><td style="padding:16px 24px;">
              <p style="font-size:12px;font-weight:700;color:#64748b;margin:0 0 10px;
                         text-transform:camelcase;letter-spacing:0.5px;">Your Journey Progress</p>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  ${[30, 60, 90, 180].map(p => `
                  <td width="25%" style="text-align:center;">
                    <div style="display:inline-block;width:32px;height:32px;border-radius:50%;
                      background:${p <= payload.period ? '#60ae56' : '#e2e8f0'};
                      line-height:32px;font-size:12px;font-weight:700;
                      color:${p <= payload.period ? '#ffffff' : '#94a3b8'};">
                      ${p}
                    </div>
                    <p style="margin:6px 0 0;font-size:11px;
                      color:${p <= payload.period ? '#60ae56' : '#94a3b8'};font-weight:600;">
                      Day ${p}
                    </p>
                  </td>`).join('')}
                </tr>
              </table>
            </td></tr>
          </table>

          <!-- Closing message -->
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#eef3fc;border-left:4px solid #60ae56;border-radius:0 8px 8px 0;margin:0 0 28px;">
            <tr><td style="padding:16px 20px;">
              <p style="font-size:14px;color:#374151;margin:0;line-height:1.7;">
                ${closing}
              </p>
            </td></tr>
          </table>

          <!-- Sign-off -->
          <p style="font-size:14px;color:#374151;margin:0 0 4px;">Best Regards,</p>
          <p style="font-size:14px;color:#2b57a5;font-weight:700;margin:0;">Gayathri Rao</p>
        </td>
      </tr>

      <!-- Footer -->
      <tr>
        <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:18px 40px;text-align:center;">
          <p style="font-size:11px;color:#94a3b8;margin:0;">
            © ${new Date().getFullYear()} Envirocare Labs. All rights reserved. — eSTEP
          </p>
        </td>
      </tr>

    </table>
  </td></tr>
</table>
</body>
</html>`

  await transporter.sendMail({
    from: `"eSTEP – Envirocare Labs" <${process.env.SMTP_USER}>`,
    to: payload.employeeEmail,
    cc: resolveCc(payload.period),
    subject,
    html,
    attachments: [LOGO_ATTACHMENT],
  })
}