import { createTransporter, FROM_ADDRESS, CC_ADDRESS } from '@/lib/email/transporter'

const PERIOD_LABEL: Record<number, string> = {
  30: '30-Day (One Month)',
  60: '60-Day (Second Month)',
  90: '90-Day (Third Month)',
}

interface Payload {
  to:            string
  approverName:  string
  employeeName:  string
  employeeCode:  string
  evaluatorName: string
  period:        30 | 60 | 90
  comments:      string
  approvedAt:    Date
}

export async function sendApproverConfirmation(payload: Payload) {
  const transporter = createTransporter()

  const approvedDate = payload.approvedAt.toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })

  const html = `
  <!DOCTYPE html>
  <html>
  <body style="margin:0;padding:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
    <div style="max-width:620px;margin:32px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.08);">

      <!-- Header -->
      <div style="background:#c2410c;padding:28px 32px;">
        <p style="margin:0;font-size:11px;color:#fed7aa;letter-spacing:1px;text-transform:uppercase;">
          Approval Confirmation
        </p>
        <h1 style="margin:6px 0 0;font-size:22px;font-weight:700;color:#fff;">
          ${PERIOD_LABEL[payload.period]} Approved
        </h1>
      </div>

      <!-- Body -->
      <div style="padding:28px 32px;">
        <p style="font-size:15px;color:#374151;margin:0 0 4px;">
          Hi <strong>${payload.approverName}</strong>,
        </p>
        <p style="font-size:14px;color:#6b7280;margin:0 0 24px;">
          You have successfully approved the <strong>${PERIOD_LABEL[payload.period]} Evaluation</strong>
          submitted by <strong>${payload.evaluatorName}</strong>
          for <strong>${payload.employeeName}</strong> (${payload.employeeCode})
          on <strong>${approvedDate}</strong>.
        </p>

        <!-- Comments box -->
        ${payload.comments ? `
        <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:16px 20px;margin-bottom:24px;">
          <p style="margin:0 0 6px;font-size:11px;font-weight:600;color:#c2410c;text-transform:uppercase;letter-spacing:0.5px;">
            Your Comments
          </p>
          <p style="margin:0;font-size:14px;color:#374151;line-height:1.6;">
            ${payload.comments}
          </p>
        </div>` : `
        <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:14px 18px;margin-bottom:24px;">
          <p style="margin:0;font-size:13px;color:#9ca3af;font-style:italic;">
            No comments provided.
          </p>
        </div>`}

        <p style="font-size:13px;color:#9ca3af;margin:0;">
          This is a confirmation of your approval for your records.
        </p>
      </div>

      <!-- Footer -->
      <div style="background:#f9fafb;padding:16px 32px;border-top:1px solid #f3f4f6;">
        <p style="margin:0;font-size:11px;color:#9ca3af;text-align:center;">
          This email was sent by the HR Evaluation System · EnviroCare Labs
        </p>
      </div>

    </div>
  </body>
  </html>`

  await transporter.sendMail({
    from:    FROM_ADDRESS,
    to:      payload.to,
    cc:      CC_ADDRESS,
    subject: `Approval Confirmed — ${payload.employeeName} · ${PERIOD_LABEL[payload.period]}`,
    html,
  })
}