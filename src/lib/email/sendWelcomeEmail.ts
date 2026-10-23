import { createTransporter, CC_ADDRESS, LOGO_ATTACHMENT } from './transporter'


interface WelcomeEmailPayload {
  employeeName: string
  employeeEmail: string
  employeeCode: string
  department: string
  designation: string
  joiningDate: string | Date
  evaluatorName: string
  evaluatorEmails: string[]
  approverName: string
}

function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

export async function sendWelcomeEmail(payload: WelcomeEmailPayload) {

  const transporter = createTransporter()

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Welcome to eSTEP</title>
</head>
<body style="margin:0;padding:0;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0"
  bgcolor="#eef3fc"
  style="background:linear-gradient(135deg, #eef3fc 0%, #e8f5e6 100%);padding:32px 0;">
  <tr><td align="center" style="padding:0 16px;">
      
    <img
      src="cid:envirocare-logo"
      alt="Envirocare Labs"
      width="300"
      height="80"
    />
     <p style="margin:0 0 4px;font-size:26px; font-weight:bold;letter-spacing:2px;line-height:1;">
      <span style="color:#60ae56;">e</span><span style="color:#2b57a5;">STEP</span>
    </p>
    <p style="margin:0 0 20px;font-size:12px;color:#4a6fa5;letter-spacing:0.4px;">
      Employee&apos;s Structured Tracking and Evaluation Platform
    </p>

     <table width="600" cellpadding="0" cellspacing="0"
      style="background:#ffffff;border-radius:12px;overflow:hidden;
             box-shadow:0 2px 16px rgba(0,0,0,0.10);">

        <!-- Body -->
        <tr>
          <td style="padding:36px 40px;">
            <p style="font-size:16px;color:#1e293b;margin:0 0 8px;">Hi <strong>${payload.employeeName}</strong>,</p>
            <p style="font-size:16px;color:#1e293b;margin:0 0 24px;font-weight:600;">Welcome aboard!</p>

            <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px;">
              As you begin your journey with us, we're excited to introduce you to <strong>eSTEP</strong> — a powerful framework designed to support your growth through your first <strong>30, 60, and 90 days</strong>.
            </p>

            <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 24px;">
              eSTEP isn't just an evaluation tool — it's a guided pathway designed to help you set clear expectations, track meaningful progress, receive timely feedback, and celebrate important milestones along the way.
            </p>

            <!-- Values -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#eef3fc;border-left:4px solid #60ae56;border-radius:0 8px 8px 0;margin:0 0 28px;">
              <tr><td style="padding:20px 24px;">
                <p style="font-size:13px;font-weight:700;color:#60ae56;margin:0 0 12px;letter-spacing:0.5px;">At every stage, eSTEP reflects who we are:</p>
                <table cellpadding="0" cellspacing="0">
                  <tr><td style="padding:4px 0;font-size:14px;color:#374151;"><strong>Care</strong> – We support you at every step of your journey</td></tr>
                  <tr><td style="padding:4px 0;font-size:14px;color:#374151;"><strong>Growth</strong> – We focus on continuous learning and development</td></tr>
                  <tr><td style="padding:4px 0;font-size:14px;color:#374151;"><strong>Collaboration</strong> – We grow stronger together through shared goals</td></tr>
                  <tr><td style="padding:4px 0;font-size:14px;color:#374151;"><strong>Trust</strong> – We empower you with ownership and transparency</td></tr>
                  <tr><td style="padding:4px 0;font-size:14px;color:#374151;"><strong>Quality</strong> – We strive for excellence in everything we do</td></tr>
                </table>
              </td></tr>
            </table>

            <!-- Employee Info -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin:0 0 28px;">
              <tr>
                <td style="padding:16px 24px;">
                  <p style="font-size:13px;font-weight:700;color:#64748b;margin:0 0 12px;text-transform:camelcase;letter-spacing:0.5px;">Your Details</p>
                  <table cellpadding="0" cellspacing="4">
                    <tr>
                      <td style="font-size:13px;color:#64748b;padding:3px 12px 3px 0;white-space:nowrap;">Employee Code</td>
                      <td style="font-size:13px;color:#1e293b;font-weight:600;">${payload.employeeCode}</td>
                    </tr>
                    <tr>
                      <td style="font-size:13px;color:#64748b;padding:3px 12px 3px 0;">Department</td>
                      <td style="font-size:13px;color:#1e293b;font-weight:600;">${payload.department}</td>
                    </tr>
                    <tr>
                      <td style="font-size:13px;color:#64748b;padding:3px 12px 3px 0;">Designation</td>
                      <td style="font-size:13px;color:#1e293b;font-weight:600;">${payload.designation}</td>
                    </tr>
                    <tr>
                      <td style="font-size:13px;color:#64748b;padding:3px 12px 3px 0;">Date of Joining</td>
                      <td style="font-size:13px;color:#1e293b;font-weight:600;">${formatDate(payload.joiningDate)}</td>
                    </tr>
                    <tr>
                      <td style="font-size:13px;color:#64748b;padding:3px 12px 3px 0;">Evaluator</td>
                      <td style="font-size:13px;color:#1e293b;font-weight:600;">${payload.evaluatorName}</td>
                    </tr>
                    <tr>
                      <td style="font-size:13px;color:#64748b;padding:3px 12px 3px 0;">Section Incharge</td>
                      <td style="font-size:13px;color:#1e293b;font-weight:600;">${payload.approverName}</td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>

            <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 8px;">
              Your 30-60-90 journey will help you build confidence, align with your role, and unlock your full potential.
            </p>
            <p style="font-size:14px;color:#374151;line-height:1.7;margin:0;">
              We're here to support you — let's make this journey impactful together!
            </p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 40px;text-align:center;">
            <p style="font-size:12px;color:#94a3b8;margin:0;">© ${new Date().getFullYear()} Envirocare Labs. All rights reserved. — eSTEP</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>
`

  const ccList = [...payload.evaluatorEmails, ...(CC_ADDRESS ? [CC_ADDRESS] : [])]

  await transporter.sendMail({
    from: `"eSTEP – Envirocare Labs" <${process.env.SMTP_USER}>`,
    to: payload.employeeEmail,
    cc: ccList.length > 0 ? ccList.join(', ') : undefined,
    subject: 'Welcome to eSTEP: Your 30-60-90 Growth Journey',
    html,
    attachments: [LOGO_ATTACHMENT],
  })
}