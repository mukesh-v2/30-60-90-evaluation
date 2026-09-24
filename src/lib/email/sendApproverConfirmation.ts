import { createTransporter, FROM_ADDRESS, resolveCc, LOGO_ATTACHMENT } from '@/lib/email/transporter'

const PERIOD_LABEL: Record<number, string> = {
  30:  '30-Day (One Month)',
  60:  '60-Day (Second Month)',
  90:  '90-Day (Third Month)',
  180: '6-Month (180-Day)',
}

const PERIOD_COLOR: Record<number, { banner: string; accent: string; bg: string; border: string; label: string }> = {
  30:  { banner: 'linear-gradient(135deg,#1e40af 0%,#2b57a5 100%)', accent: '#2b57a5', bg: '#eff6ff', border: '#bfdbfe', label: '#1e40af' },
  60:  { banner: 'linear-gradient(135deg,#6b21a8 0%,#7c3aed 100%)', accent: '#7c3aed', bg: '#faf5ff', border: '#e9d5ff', label: '#6b21a8' },
  90:  { banner: 'linear-gradient(135deg,#14532d 0%,#059669 100%)', accent: '#059669', bg: '#f0fdf4', border: '#bbf7d0', label: '#14532d' },
  180: { banner: 'linear-gradient(135deg,#0f766e 0%,#14b8a6 100%)', accent: '#0f766e', bg: '#f0fdfa', border: '#99f6e4', label: '#0f766e' },
}

interface Payload {
  to:            string
  approverName:  string
  employeeName:  string
  employeeCode:  string
  evaluatorName: string
  period:        30 | 60 | 90 | 180
  comments:      string
  approvedAt:    Date
}

export async function sendApproverConfirmation(payload: Payload) {
  const transporter = createTransporter()
  const pc = PERIOD_COLOR[payload.period]

  const approvedDate = payload.approvedAt.toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Approval Received — ${PERIOD_LABEL[payload.period]}</title>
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

      <!-- Banner -->
      <tr>
        <td style="background:${pc.banner};padding:18px 40px;text-align:center;">
          <p style="margin:0;font-size:14px;font-weight:700;color:#ffffff;
                     letter-spacing:1px;text-transform:uppercase;">
            ${PERIOD_LABEL[payload.period]} — Approval Received
          </p>
        </td>
      </tr>

      <!-- Body -->
      <tr>
        <td style="padding:36px 40px;">

          <p style="font-size:16px;color:#1e293b;margin:0 0 16px;">
            Hi <strong>${payload.approverName}</strong>,
          </p>

          <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 24px;">
            You have successfully approved the
            <strong>${PERIOD_LABEL[payload.period]} Evaluation</strong> submitted by
            <strong>${payload.evaluatorName}</strong> for
            <strong>${payload.employeeName}</strong> (${payload.employeeCode}).
          </p>

          <!-- Approval details card -->
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:${pc.bg};border:1px solid ${pc.border};
                   border-left:4px solid ${pc.accent};border-radius:0 8px 8px 0;margin:0 0 24px;">
            <tr><td style="padding:16px 24px;">
              <p style="font-size:13px;font-weight:700;color:${pc.label};margin:0 0 12px;
                         letter-spacing:0.5px;">Approval Details</p>
              <table cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-size:13px;color:#64748b;padding:3px 16px 3px 0;white-space:nowrap;">Employee Name</td>
                  <td style="font-size:13px;color:#1e293b;font-weight:600;">${payload.employeeName}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#64748b;padding:3px 16px 3px 0;">Employee Code</td>
                  <td style="font-size:13px;color:#1e293b;font-weight:600;">${payload.employeeCode}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#64748b;padding:3px 16px 3px 0;">Submitted By</td>
                  <td style="font-size:13px;color:#1e293b;font-weight:600;">${payload.evaluatorName}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#64748b;padding:3px 16px 3px 0;">Evaluation Period</td>
                  <td style="font-size:13px;color:#1e293b;font-weight:600;">${PERIOD_LABEL[payload.period]}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#64748b;padding:3px 16px 3px 0;">Approved On</td>
                  <td style="font-size:13px;color:#1e293b;font-weight:600;">${approvedDate}</td>
                </tr>
              </table>
            </td></tr>
          </table>

          <!-- Comments block -->
          ${payload.comments ? `
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#fff7ed;border:1px solid #fed7aa;
                   border-left:4px solid #f97316;border-radius:0 8px 8px 0;margin:0 0 24px;">
            <tr><td style="padding:16px 20px;">
              <p style="font-size:11px;font-weight:700;color:#c2410c;
                         text-transform:uppercase;letter-spacing:0.5px;margin:0 0 8px;">
                Your Comments
              </p>
              <p style="font-size:14px;color:#374151;line-height:1.7;margin:0;">
                ${payload.comments}
              </p>
            </td></tr>
          </table>` : `
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:14px 18px;">
              <p style="font-size:13px;color:#94a3b8;font-style:italic;margin:0;">
                No comments provided.
              </p>
            </td></tr>
          </table>`}

          <p style="font-size:13px;color:#94a3b8;margin:0;">
            This is a confirmation of your approval for your records. No further action is required.
          </p>

        </td>
      </tr>

      <!-- Footer -->
      <tr>
        <td style="background:#f8fafc;border-top:1px solid #e2e8f0;
                   padding:20px 40px;text-align:center;">
          <p style="font-size:12px;color:#94a3b8;margin:0;">
            © ${new Date().getFullYear()} Envirocare Labs. All rights reserved. — eSTEP
          </p>
          <p style="font-size:11px;color:#cbd5e1;margin:4px 0 0;">
            Automated message from HR Evaluation System. Do not reply to this email.
          </p>
        </td>
      </tr>

    </table>
  </td></tr>
</table>
</body>
</html>`

  await transporter.sendMail({
    from:    FROM_ADDRESS,
    to:      payload.to,
    cc:      resolveCc(payload.period),
    subject: `Approval Confirmed — ${payload.employeeName} · ${PERIOD_LABEL[payload.period]}`,
    html,
    attachments: [LOGO_ATTACHMENT],
  })
}