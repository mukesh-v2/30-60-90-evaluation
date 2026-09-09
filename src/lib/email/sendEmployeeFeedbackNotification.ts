import { createTransporter, LOGO_ATTACHMENT } from './transporter'
import { EMPLOYEE_FEEDBACK_180_QUESTIONS, employeeFeedback180ScaleLabel } from '@/lib/utils/employeeFeedback180'

const PERIOD_LABEL: Record<30 | 60 | 90 | 180, string> = {
  30:  '30-Day (One Month)',
  60:  '60-Day (Second Month)',
  90:  '90-Day (Third Month)',
  180: '6-Month (180-Day)',
}

interface EmployeeFeedback180 {
  timelyFeedback:     number
  clearAndSpecific:   number
  clearExpectations:  number
  approachable:       number
  recognisesGrowth:   number
  supportSuggestion?: string
}

interface FeedbackNotificationPayload {
  to:              string
  recipientName:   string
  employeeName:    string
  employeeCode:    string
  period:          30 | 60 | 90 | 180
  // period 30/60/90: free-text feedback. period 180: structured rating of the evaluator (see below).
  feedback?:            string
  employeeFeedback180?: EmployeeFeedback180
  submittedAt:     Date
}

function buildFeedbackBoxHtml(payload: FeedbackNotificationPayload): string {
  if (payload.employeeFeedback180) {
    const fb = payload.employeeFeedback180
    const rows = EMPLOYEE_FEEDBACK_180_QUESTIONS.map(q => `
      <tr style="border-bottom:1px solid #bbf7d0;">
        <td style="padding:8px 0;font-size:13px;color:#374151;">${q.question}</td>
        <td style="padding:8px 0 8px 12px;font-size:13px;font-weight:700;color:#166534;white-space:nowrap;text-align:right;">
          ${employeeFeedback180ScaleLabel((fb as any)[q.key])}
        </td>
      </tr>`).join('')

    return `
      <p style="font-size:12px;font-weight:700;color:#166534;margin:0 0 10px;
                 text-transform:camelcase;letter-spacing:0.5px;">
        Feedback on Evaluator
      </p>
      <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 12px;">
        ${rows}
      </table>
      ${fb.supportSuggestion ? `
      <p style="font-size:12px;font-weight:700;color:#166534;margin:12px 0 6px;
                 text-transform:camelcase;letter-spacing:0.5px;">
        One thing the evaluator could do better
      </p>
      <p style="font-size:14px;color:#2b57a5;line-height:1.8;margin:0;white-space:pre-wrap;">
        ${fb.supportSuggestion}
      </p>` : ''}
    `
  }

  return `
    <p style="font-size:12px;font-weight:700;color:#166534;margin:0 0 10px;
               text-transform:camelcase;letter-spacing:0.5px;">
      Employee Feedback
    </p>
    <p style="font-size:14px;color:#2b57a5;line-height:1.8;margin:0;
               white-space:pre-wrap;">
      ${payload.feedback}
    </p>
  `
}

export async function sendEmployeeFeedbackNotification(payload: FeedbackNotificationPayload) {
  const transporter = createTransporter()

  const submittedDate = payload.submittedAt.toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Employee Feedback Submitted</title>
</head>
<body style="margin:0;padding:0;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0"
  bgcolor="#eef3fc"
  style="background:linear-gradient(135deg,#eef3fc 0%,#e8f5e6 100%);padding:32px 0;">
  <tr><td align="center" style="padding:0 16px;">

    <!-- Logo -->
    <img src="cid:envirocare-logo"
         alt="Envirocare Labs" width="300" height="80"/>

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

      <!-- Banner -->
      <tr>
        <td style="background:linear-gradient(135deg,#2b57a5 0%,#60ae56 100%);
                   padding:18px 40px;text-align:center;">
          <p style="margin:0;font-size:14px;font-weight:700;color:#ffffff;
                     letter-spacing:1px;text-transform:camelcase;">
            Employee Feedback Received — ${PERIOD_LABEL[payload.period]}
          </p>
        </td>
      </tr>

      <!-- Body -->
      <tr>
        <td style="padding:36px 40px;">

          <p style="font-size:16px;color:#1e293b;margin:0 0 20px;">
            Hi <strong>${payload.recipientName}</strong>,
          </p>

          <p style="font-size:14px;color:#374151;line-height:1.8;margin:0 0 28px;">
            <strong>${payload.employeeName}</strong> (${payload.employeeCode}) has submitted their
            feedback for the <strong>${PERIOD_LABEL[payload.period]} Evaluation</strong>
            on <strong>${submittedDate}</strong>.
          </p>

          <!-- Feedback box -->
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#f0fdf4;border:1px solid #bbf7d0;
                   border-left:4px solid #60ae56;border-radius:0 8px 8px 0;margin:0 0 28px;">
            <tr><td style="padding:20px 24px;">
              ${buildFeedbackBoxHtml(payload)}
            </td></tr>
          </table>

          <!-- Journey progress -->
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin:0 0 28px;">
            <tr><td style="padding:16px 24px;">
              <p style="font-size:12px;font-weight:700;color:#64748b;margin:0 0 10px;
                         text-transform:camelcase;letter-spacing:0.5px;">Journey Progress</p>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  ${([30, 60, 90, 180] as const).map(p => `
                  <td width="25%" style="text-align:center;">
                    <div style="display:inline-block;width:32px;height:32px;border-radius:50%;
                      background:${p <= payload.period ? '#60ae56' : '#e2e8f0'};
                      line-height:32px;font-size:12px;font-weight:700;
                      color:${p <= payload.period ? '#ffffff' : '#94a3b8'};">
                      ${p}
                    </div>
                    <p style="margin:6px 0 0;font-size:11px;font-weight:600;
                      color:${p <= payload.period ? '#60ae56' : '#94a3b8'};">
                      Day ${p}
                    </p>
                  </td>`).join('')}
                </tr>
              </table>
            </td></tr>
          </table>

          <p style="font-size:13px;color:#9ca3af;margin:0;">
            This is an automated notification from the eSTEP HR Evaluation System.
          </p>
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
    to:      payload.to,
    subject: `Employee Feedback Received — ${payload.employeeName} · ${PERIOD_LABEL[payload.period]}`,
    html,
    attachments: [LOGO_ATTACHMENT],
  })
}