import { createTransporter, FROM_ADDRESS, CC_ADDRESS, LOGO_ATTACHMENT } from './transporter'

export type Decision180 = 'confirm_employment' | 'extend_probation' | 'discontinue_services'

interface Payload {
  employeeName:  string
  employeeEmail: string
  role:          string
  hrName:        string
  decision:      Decision180
  dateOfJoining: string
  confirmationDate?:      string
  extensionPeriod?:       string
  revisedReviewDate?:     string
  focusAreas?:            string
  specificExpectations?:  string
  lastWorkingDate?:       string
  personalNote?:          string
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function buildContent(payload: Payload): { subject: string; bodyHtml: string; signOff: string } {
  const agreementClause = `All other terms and conditions of your employment shall remain unchanged and continue to be governed by your employment agreement dated ${formatDate(payload.dateOfJoining)}, signed at the time of joining.`

  if (payload.decision === 'confirm_employment') {
    return {
      subject: `Confirmation of employment — ${payload.employeeName}`,
      signOff: 'Warm regards,',
      bodyHtml: `
        <p>Dear ${payload.employeeName},</p>
        <p>Congratulations, and thank you. Following your six-month evaluation, we are very glad to confirm the successful completion of your probation with Envirocare Labs, with effect from ${formatDate(payload.confirmationDate!)}.</p>
        <p>Over these months you have shown the qualities we value in the role of ${payload.role}, and it is a pleasure to take you on the company rolls.</p>
        <p>With your confirmation, your leave entitlement commences from ${formatDate(payload.confirmationDate!)}, in line with the company leave policy. Your manager will also share a few focus areas to support your continued growth.</p>
        <p>We truly value your contribution and look forward to the journey ahead with you.</p>
        <p>${agreementClause}</p>
      `,
    }
  }

  if (payload.decision === 'extend_probation') {
    return {
      subject: `Extension of probation — ${payload.employeeName}`,
      signOff: 'Warm regards,',
      bodyHtml: `
        <p>Dear ${payload.employeeName},</p>
        <p>Thank you for your efforts over the past six months. Following your evaluation, and to give you a fair opportunity to fully meet the expectations of your role, your probation will be extended by ${payload.extensionPeriod}, with a revised review date of ${formatDate(payload.revisedReviewDate!)}.</p>
        <p>To be transparent about why: the standard expected in the role has not yet been fully met in ${payload.focusAreas}. During the extension we would like to see ${payload.specificExpectations}, and your manager will stay closely in touch with regular feedback and support.</p>
        <p>We are confident that with focused effort you can reach the standard, and we will be glad to review again at the end of this period.</p>
        <p>Please feel free to speak with your manager or HR at any time — we are here to help you succeed.</p>
        <p>${agreementClause}</p>
      `,
    }
  }

  return {
    subject: `Conclusion of services — ${payload.employeeName}`,
    signOff: 'With best wishes,',
    bodyHtml: `
      <p>Dear ${payload.employeeName},</p>
      <p>Thank you for your time and effort with Envirocare Labs over the past months. After careful consideration of your six-month evaluation, and much thought, we have concluded that we are unable to confirm your employment in the role of ${payload.role} at this time.</p>
      <p>We understand this is difficult news, and it is not a decision we have taken lightly. Your association with Envirocare Labs will conclude with effect from ${formatDate(payload.lastWorkingDate!)}.</p>
      <p>This outcome reflects the requirements of the role, notwithstanding the effort you have shown and the support extended during this period.</p>
      <p>HR will be in touch to take you through the notice period, handover and full and final settlement, and to answer any questions you may have. We sincerely thank you for your contribution and wish you every success in the road ahead.</p>
      ${payload.personalNote ? `<p>${payload.personalNote}</p>` : ''}
      <p>This conclusion of services is in accordance with your employment agreement dated ${formatDate(payload.dateOfJoining)}, signed at the time of joining; until your last working day, all terms and conditions of your employment shall continue to apply.</p>
    `,
  }
}

export async function sendHRDecision180Email(payload: Payload) {
  const transporter = createTransporter()
  const { subject, bodyHtml, signOff } = buildContent(payload)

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

    <img src="cid:envirocare-logo"
         alt="Envirocare Labs" width="300" height="80"/>

    <p style="margin:8px 0 4px;font-size:26px;font-weight:bold;letter-spacing:2px;line-height:1;">
      <span style="color:#60ae56;">e</span><span style="color:#2b57a5;">STEP</span>
    </p>
    <p style="margin:0 0 20px;font-size:12px;color:#4a6fa5;letter-spacing:0.4px;">
      Employee&apos;s Structured Tracking and Evaluation Platform
    </p>

    <table width="600" cellpadding="0" cellspacing="0"
      style="background:#ffffff;border-radius:12px;overflow:hidden;
             box-shadow:0 2px 16px rgba(0,0,0,0.10);">
      <tr>
        <td style="padding:36px 40px;font-size:14px;color:#374151;line-height:1.8;">
          ${bodyHtml}
          <p style="margin-top:28px;">${signOff}</p>
          <p style="margin:0;"><strong>${payload.hrName}</strong><br/>
          Human Resources &middot; Envirocare Labs</p>
        </td>
      </tr>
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
    cc:      CC_ADDRESS,
    subject,
    html,
    attachments: [LOGO_ATTACHMENT],
  })
}
