import fs from 'fs'
import path from 'path'
import { createTransporter, resolveCc, LOGO_ATTACHMENT } from './transporter'
import { IParameterScore } from '@/models/Evaluation'

interface ApprovalEntry {
  approverName:     string
  approverComments: string
  approvedAt?:      string
}

interface FeedbackEmailPayload {
  employeeName:     string
  employeeEmail:    string
  employeeCode:     string
  period:           30 | 60 | 90 | 180
  evaluatorName:    string
  scores:           IParameterScore[]
  approverName:     string
  approverComments: string
  approvals?:       ApprovalEntry[]   // ← ADD THIS
  feedbackToken:    string
  baseUrl:          string
}

const PERIOD_LABEL: Record<number, string> = {
  30:  '30-Day',
  60:  '60-Day',
  90:  '90-Day',
  180: '6-Month',
}

const CONTENT: Record<30 | 60 | 90 | 180, { subject: string; body: string }> = {
  30: {
    subject: 'Share Your Feedback – 30-Day eSTEP Check-In',
    body: `Following your manager's feedback on your 30-day eSTEP evaluation, we invite you to share your experience.<br/><br/>
           Please take a moment to complete your feedback using the link below. Your inputs will help us support your growth more effectively.<b> Please be assured that this Employee Feedback will only be shared with the HR Team.</b>`,
  },
  60: {
    subject: 'Share Your Feedback – 60-Day eSTEP Check-In',
    body: `As a follow-up to your 60-day eSTEP evaluation and your manager's feedback, we'd love to hear from you.<br/><br/>
           Please use the link below to share your feedback. Your perspective is valuable in helping us enhance your learning and development journey.<b> Please be assured that this Employee Feedback will only be shared with the HR Team.</b>`,
  },
  90: {
    subject: 'Share Your Feedback – 90-Day eSTEP Check-In',
    body: `Following your 90-day eSTEP evaluation and your manager's feedback, we invite you to share your overall experience.<br/><br/>
           Please take a few minutes to complete your feedback using the link below.<b> Please be assured that this Employee Feedback will only be shared with the HR Team.</b>`,
  },
  // Placeholder pending the user's final 6-month feedback-request copy
  180: {
    subject: 'Share Your Feedback – 6-Month eSTEP Check-In',
    body: `Following your 6-month eSTEP evaluation and your manager's feedback, we invite you to share your overall experience.<br/><br/>
           Please take a few minutes to complete your feedback using the link below.<b> Please be assured that this Employee Feedback will only be shared with the HR Team.</b>`,
  },
}

const RATING_LABEL: Record<string, string> = {
  below_average:        'Below Average',
  needs_improvement:    'Needs Improvement',
  meets_expectation:    'Meets Expectation',
  exceeds_expectation:  'Exceeds Expectation',
  BA: 'Below Average',
  ME: 'Meets Expectation',
  BE: 'Below Expectation',
  EE: 'Exceeds Expectation',
}

const RATING_COLOR: Record<string, string> = {
  below_average:       '#ef4444',
  needs_improvement:   '#f97316',
  meets_expectation:   '#60ae56',
  exceeds_expectation: '#2b57a5',
  BA: '#ef4444',
  ME: '#60ae56',
  BE: '#f97316',
  EE: '#2b57a5',
}

export async function sendEmployeeFeedbackEmail(payload: FeedbackEmailPayload) {
  const transporter = createTransporter()
  const { subject, body } = CONTENT[payload.period]
  const feedbackUrl = `${payload.baseUrl}/employee-feedback/${payload.feedbackToken}`

  const scoresHtml = payload.scores.map((s, i) => `
    <tr style="background:${i % 2 === 0 ? '#f8fafc' : '#ffffff'};">
      <td style="padding:10px 14px;font-size:13px;color:#374151;border-bottom:1px solid #e2e8f0;">
        ${s.parameter}
      </td>
      <td style="padding:10px 14px;font-size:13px;font-weight:600;border-bottom:1px solid #e2e8f0;
                 color:${RATING_COLOR[s.rating] ?? '#374151'};">
        ${RATING_LABEL[s.rating] ?? s.rating}
      </td>
      <td style="padding:10px 14px;font-size:13px;color:#64748b;border-bottom:1px solid #e2e8f0;">
        ${s.remark || '—'}
      </td>
    </tr>
  `).join('')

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

    <!-- Logo -->
    <img src="cid:envirocare-logo" alt="Envirocare Labs" width="300" height="80"/>

    <!-- eSTEP title -->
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
        <td style="background:linear-gradient(135deg,#2b57a5 0%,#60ae56 100%);
                   padding:18px 40px;text-align:center;">
          <p style="margin:0;font-size:14px;font-weight:700;color:#ffffff;
                     letter-spacing:1px;text-transform:camelcase;">
            ${PERIOD_LABEL[payload.period]} Evaluation — Employee Feedback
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

          <!-- Evaluation Summary -->
          <p style="font-size:13px;font-weight:700;color:#64748b;margin:0 0 10px;
                     text-transform:camelcase;letter-spacing:0.5px;">
            Evaluation Summary by ${payload.evaluatorName}
          </p>
          <table width="100%" cellpadding="0" cellspacing="0"
            style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;margin:0 0 28px;">
            <thead>
              <tr style="background:#f1f5f9;">
                <th style="text-align:left;padding:10px 14px;font-size:12px;color:#64748b;
                            font-weight:700;text-transform:camelcase;letter-spacing:0.4px;
                            border-bottom:1px solid #e2e8f0;">Parameter</th>
                <th style="text-align:left;padding:10px 14px;font-size:12px;color:#64748b;
                            font-weight:700;text-transform:camelcase;letter-spacing:0.4px;
                            border-bottom:1px solid #e2e8f0;">Rating</th>
                <th style="text-align:left;padding:10px 14px;font-size:12px;color:#64748b;
                            font-weight:700;text-transform:camelcase;letter-spacing:0.4px;
                            border-bottom:1px solid #e2e8f0;">Remarks</th>
              </tr>
            </thead>
            <tbody>
              ${scoresHtml}
            </tbody>
          </table>

          <!-- Approver Comments (all approvers) -->
${(() => {
  const entries: ApprovalEntry[] =
  payload.approvals && payload.approvals.length > 0
    ? [...payload.approvals].sort((a, b) =>
        a.approvedAt && b.approvedAt
          ? new Date(a.approvedAt).getTime() - new Date(b.approvedAt).getTime()
          : 0
      )
    : payload.approverComments
      ? [{ approverName: payload.approverName || 'Approver', approverComments: payload.approverComments }]
      : []

  if (entries.length === 0) return ''

  return entries.map((entry, i) => `
    <table width="100%" cellpadding="0" cellspacing="0"
      style="background:#eef3fc;border-left:4px solid #2b57a5;
             border-radius:0 8px 8px 0;margin:0 0 12px;">
      <tr><td style="padding:16px 20px;">
        <p style="font-size:12px;font-weight:700;color:#2b57a5;margin:0 0 6px;letter-spacing:0.5px;">
          Approver ${i + 1}: ${entry.approverName}
          ${entry.approvedAt ? `<span style="font-weight:400;color:#94a3b8;margin-left:8px;">· ${new Date(entry.approvedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>` : ''}
        </p>
        <p style="font-size:14px;color:#374151;margin:0;line-height:1.7;">
          ${entry.approverComments}
        </p>
      </td></tr>
    </table>
  `).join('')
})()}

          <!-- Feedback CTA -->
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;margin:0 0 28px;">
            <tr><td style="padding:20px 24px;text-align:center;">
              <p style="font-size:14px;color:#374151;margin:0 0 16px;">
                Please share your feedback using the button below.
              </p>
              <a href="${feedbackUrl}"
                style="background:#60ae56;
                       color:white;padding:12px 32px;border-radius:6px;
                       text-decoration:none;font-weight:bold;font-size:14px;
                       display:inline-block;">Share My Feedback</a>
            </td></tr>
          </table>
        </td>
      </tr>
      <!-- Footer -->
      <tr>
        <td style="background:#f8fafc;border-top:1px solid #e2e8f0;
                   padding:18px 40px;text-align:center;">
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
    from:    `"eSTEP – Envirocare Labs" <${process.env.SMTP_USER}>`,
    to:      payload.employeeEmail,
    cc:      resolveCc(payload.period),
    subject,
    html,
    attachments: [LOGO_ATTACHMENT],
  })
}