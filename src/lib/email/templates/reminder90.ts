import { LOGO_URL } from '../transporter'

interface TemplateData {
  evaluatorName:   string
  employeeName:    string
  employeeCode:    string
  department:      string
  joiningDate:     string
  evaluationLink:  string
  dayTrigger:      number
  isFinalReminder: boolean
}

export function generateReminder90Template(d: TemplateData): { subject: string; html: string } {
  const subject = d.isFinalReminder
    ? `[Final Reminder] 90-Day Evaluation – ${d.employeeName} (${d.employeeCode})`
    : `[Reminder] 90-Day Evaluation – ${d.employeeName} (${d.employeeCode})`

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

    <img src="${LOGO_URL}"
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
        <td style="background:linear-gradient(135deg,#14532d 0%,#059669 100%);
                   padding:18px 40px;text-align:center;">
          <p style="margin:0;font-size:14px;font-weight:700;color:#60ae56;
                     letter-spacing:1px;text-transform:camelcase;">
            90-Day Performance Evaluation — Final Stage
            ${d.isFinalReminder
              ? '&nbsp;<span style="background:#dc2626;color:#fff;padding:3px 10px;border-radius:4px;font-size:11px;font-weight:700;letter-spacing:0.5px;">Final Reminder</span>'
              : ''}
          </p>
        </td>
      </tr>

      <!-- Body -->
      <tr>
        <td style="padding:36px 40px;">

          <p style="font-size:16px;color:#1e293b;margin:0 0 16px;">
            Dear <strong>${d.evaluatorName}</strong>,
          </p>

          <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 24px;">
            ${d.isFinalReminder
              ? 'This is your <strong>final reminder</strong> to submit the 90-day performance evaluation for the employee below. This is the <strong>final stage</strong> of their eSTEP journey — please complete it at the earliest.Your final evaluation is important in recognizing progress, identifying future opportunities, and setting the direction ahead. Your commitment drives both employee growth and overall team success. Thank you for your leadership and accountability.'
              : `You have a pending <strong>90-Day Evaluation</strong> to complete. This is a reminder at <strong>Day ${d.dayTrigger}</strong>. This is the <strong>final evaluation stage</strong> — your assessment is critical for the employee's confirmation review. Your final evaluation is important in recognizing progress, identifying future opportunities, and setting the direction ahead. Your commitment drives both employee growth and overall team success.
Thank you for your leadership and accountability.
`}
          </p>

          <!-- Important note for 90-day -->
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#f0fdf4;border:1px solid #bbf7d0;
                   border-left:4px solid #60ae56;border-radius:0 8px 8px 0;margin:0 0 24px;">
            <tr><td style="padding:14px 18px;">
              <p style="font-size:14px;color:#166534;margin:0;line-height:1.6;">
                Your detailed feedback will directly inform the HR decision.
              </p>
            </td></tr>
          </table>

          <!-- Employee info -->
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#f0fdf4;border:1px solid #bbf7d0;
                   border-left:4px solid #059669;border-radius:0 8px 8px 0;margin:0 0 28px;">
            <tr><td style="padding:16px 24px;">
              <p style="font-size:13px;font-weight:700;color:#14532d;margin:0 0 12px;
                         letter-spacing:0.5px;">Employee Details</p>
              <table cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-size:13px;color:#64748b;padding:3px 16px 3px 0;white-space:nowrap;">Employee Name</td>
                  <td style="font-size:13px;color:#1e293b;font-weight:600;">${d.employeeName}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#64748b;padding:3px 16px 3px 0;">Employee Code</td>
                  <td style="font-size:13px;color:#1e293b;font-weight:600;">${d.employeeCode}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#64748b;padding:3px 16px 3px 0;">Department</td>
                  <td style="font-size:13px;color:#1e293b;font-weight:600;">${d.department}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#64748b;padding:3px 16px 3px 0;">Joining Date</td>
                  <td style="font-size:13px;color:#1e293b;font-weight:600;">${d.joiningDate}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#64748b;padding:3px 16px 3px 0;">Evaluation Period</td>
                  <td style="font-size:13px;color:#1e293b;font-weight:600;">90 Days (Final)</td>
                </tr>
              </table>
            </td></tr>
          </table>

          <!-- Journey progress — all green for 90-day -->
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin:0 0 28px;">
            <tr><td style="padding:16px 24px;">
              <p style="font-size:12px;font-weight:700;color:#64748b;margin:0 0 10px;
                         text-transform:uppercase;letter-spacing:0.5px;">Evaluation Journey</p>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="33%" style="text-align:center;">
                    <div style="display:inline-block;width:32px;height:32px;border-radius:50%;
                      background:#60ae56;line-height:32px;font-size:12px;font-weight:700;color:#fff;">
                      30
                    </div>
                    <p style="margin:6px 0 0;font-size:11px;color:#60ae56;font-weight:600;">Day 30 ✓</p>
                  </td>
                  <td width="33%" style="text-align:center;">
                    <div style="display:inline-block;width:32px;height:32px;border-radius:50%;
                      background:#60ae56;line-height:32px;font-size:12px;font-weight:700;color:#fff;">
                      60
                    </div>
                    <p style="margin:6px 0 0;font-size:11px;color:#60ae56;font-weight:600;">Day 60 ✓</p>
                  </td>
                  <td width="33%" style="text-align:center;">
                    <div style="display:inline-block;width:32px;height:32px;border-radius:50%;
                      background:#059669;line-height:32px;font-size:12px;font-weight:700;color:#fff;">
                      90
                    </div>
                    <p style="margin:6px 0 0;font-size:11px;color:#059669;font-weight:600;">Day 90 ← Now</p>
                  </td>
                </tr>
              </table>
            </td></tr>
          </table>

          <!-- CTA Button -->
          <table cellpadding="0" cellspacing="0" style="margin:0 0 20px;">
            <tr>
              <td style="background:#60ae56;
                         border-radius:8px;text-align:center;">
                <a href="${d.evaluationLink}"
                   style="display:inline-block;padding:14px 36px;font-size:14px;
                          font-weight:700;color:#ffffff;text-decoration:none;">
                  Complete Evaluation →
                </a>
              </td>
            </tr>
          </table>

          <p style="font-size:13px;color:#94a3b8;margin:0 0 8px;">
            If the button doesn't work, copy this link into your browser:<br/>
            <a href="${d.evaluationLink}"
               style="color:#059669;word-break:break-all;">${d.evaluationLink}</a>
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

  return { subject, html }
}