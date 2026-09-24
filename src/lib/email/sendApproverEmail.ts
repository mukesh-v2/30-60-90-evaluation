import { createTransporter, FROM_ADDRESS, resolveCc, LOGO_ATTACHMENT } from '@/lib/email/transporter'

interface ApproverEmailPayload {
  to:            string
  approverName:  string
  employeeName:  string
  employeeCode:  string
  evaluatorName: string
  period:        30 | 60 | 90 | 180
  approverToken: string
  baseUrl:       string
}

const PERIOD_LABEL: Record<number, string> = {
  30:  'One Month (30-Day)',
  60:  'Two Month (60-Day)',
  90:  'Three Month (90-Day)',
  180: 'Six Month (180-Day)',
}

const PERIOD_COLOR: Record<number, { banner: string; accent: string; bg: string; border: string; label: string }> = {
  30:  { banner: 'linear-gradient(135deg,#1e40af 0%,#2b57a5 100%)', accent: '#2b57a5', bg: '#eff6ff', border: '#bfdbfe', label: '#1e40af' },
  60:  { banner: 'linear-gradient(135deg,#6b21a8 0%,#7c3aed 100%)', accent: '#7c3aed', bg: '#faf5ff', border: '#e9d5ff', label: '#6b21a8' },
  90:  { banner: 'linear-gradient(135deg,#14532d 0%,#059669 100%)', accent: '#059669', bg: '#f0fdf4', border: '#bbf7d0', label: '#14532d' },
  180: { banner: 'linear-gradient(135deg,#0f766e 0%,#14b8a6 100%)', accent: '#0f766e', bg: '#f0fdfa', border: '#99f6e4', label: '#0f766e' },
}

export async function sendApproverEmail(payload: ApproverEmailPayload) {
  const transporter = createTransporter()
  const approveUrl  = `${payload.baseUrl}/approve/${payload.approverToken}`
  const pc          = PERIOD_COLOR[payload.period]

  console.log('[Approver Email] FROM address:', FROM_ADDRESS)

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Evaluation Awaiting Your Approval</title>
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
                     letter-spacing:1px;text-transform:camelcase;">
            ${PERIOD_LABEL[payload.period]} Evaluation — Awaiting Your Approval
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
            <strong>${payload.evaluatorName}</strong> has submitted the
            <strong>${PERIOD_LABEL[payload.period]} Evaluation</strong> for
            <strong>${payload.employeeName}</strong>. Your review and approval
            is required to complete this stage of their eSTEP journey.
          </p>

          <!-- Evaluation info -->
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:${pc.bg};border:1px solid ${pc.border};
                   border-left:4px solid ${pc.accent};border-radius:0 8px 8px 0;margin:0 0 28px;">
            <tr><td style="padding:16px 24px;">
              <p style="font-size:13px;font-weight:700;color:${pc.label};margin:0 0 12px;
                         letter-spacing:0.5px;">Evaluation Details</p>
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
              </table>
            </td></tr>
          </table>

          <!-- Journey progress -->
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin:0 0 28px;">
            <tr><td style="padding:16px 24px;">
              <p style="font-size:12px;font-weight:700;color:#64748b;margin:0 0 10px;
                         text-transform:camelcase;letter-spacing:0.5px;">Evaluation Journey</p>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="25%" style="text-align:center;">
                    <div style="display:inline-block;width:32px;height:32px;border-radius:50%;
                      background:${payload.period >= 30 ? '#2b57a5' : '#e2e8f0'};
                      line-height:32px;font-size:12px;font-weight:700;
                      color:${payload.period >= 30 ? '#fff' : '#94a3b8'};">30</div>
                    <p style="margin:6px 0 0;font-size:11px;font-weight:600;
                      color:${payload.period === 30 ? '#2b57a5' : '#60ae56'};">
                      Day 30${payload.period > 30 ? ' ✓' : ' ← Now'}
                    </p>
                  </td>
                  <td width="25%" style="text-align:center;">
                    <div style="display:inline-block;width:32px;height:32px;border-radius:50%;
                      background:${payload.period >= 60 ? '#7c3aed' : '#e2e8f0'};
                      line-height:32px;font-size:12px;font-weight:700;
                      color:${payload.period >= 60 ? '#fff' : '#94a3b8'};">60</div>
                    <p style="margin:6px 0 0;font-size:11px;font-weight:600;
                      color:${payload.period === 60 ? '#7c3aed' : payload.period > 60 ? '#60ae56' : '#94a3b8'};">
                      Day 60${payload.period === 60 ? ' ← Now' : payload.period > 60 ? ' ✓' : ''}
                    </p>
                  </td>
                  <td width="25%" style="text-align:center;">
                    <div style="display:inline-block;width:32px;height:32px;border-radius:50%;
                      background:${payload.period >= 90 ? '#059669' : '#e2e8f0'};
                      line-height:32px;font-size:12px;font-weight:700;
                      color:${payload.period >= 90 ? '#fff' : '#94a3b8'};">90</div>
                    <p style="margin:6px 0 0;font-size:11px;font-weight:600;
                      color:${payload.period === 90 ? '#059669' : payload.period > 90 ? '#60ae56' : '#94a3b8'};">
                      Day 90${payload.period === 90 ? ' ← Now' : payload.period > 90 ? ' ✓' : ''}
                    </p>
                  </td>
                  <td width="25%" style="text-align:center;">
                    <div style="display:inline-block;width:32px;height:32px;border-radius:50%;
                      background:${payload.period === 180 ? '#0f766e' : '#e2e8f0'};
                      line-height:32px;font-size:12px;font-weight:700;
                      color:${payload.period === 180 ? '#fff' : '#94a3b8'};">180</div>
                    <p style="margin:6px 0 0;font-size:11px;font-weight:600;
                      color:${payload.period === 180 ? '#0f766e' : '#94a3b8'};">
                      Day 180${payload.period === 180 ? ' ← Now' : ''}
                    </p>
                  </td>
                </tr>
              </table>
            </td></tr>
          </table>

          <!-- CTA Button -->
          <table cellpadding="0" cellspacing="0" style="margin:0 0 20px;">
            <tr>
              <td style="background:#60ae56;border-radius:8px;text-align:center;">
                <a href="${approveUrl}"
                   style="display:inline-block;padding:14px 36px;font-size:14px;
                          font-weight:700;color:#ffffff;text-decoration:none;">
                  Review &amp; Approve Evaluation →
                </a>
              </td>
            </tr>
          </table>

          <p style="font-size:13px;color:#94a3b8;margin:0 0 8px;">
            If the button doesn't work, copy this link into your browser:<br/>
            <a href="${approveUrl}"
               style="color:${pc.accent};word-break:break-all;">${approveUrl}</a>
          </p>

          <!-- Warning note -->
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;margin:16px 0 0;">
            <tr><td style="padding:12px 16px;">
              <p style="font-size:13px;color:#b91c1c;margin:0;">
                ⚠️ <strong>Note:</strong> This link is unique to you. Please do not share it with anyone.
              </p>
            </td></tr>
          </table>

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
    subject: `Action Required: Review ${payload.employeeName}'s ${PERIOD_LABEL[payload.period]} Evaluation`,
    html,
    attachments: [LOGO_ATTACHMENT],
  })
}