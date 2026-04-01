import { createTransporter, FROM_ADDRESS, CC_ADDRESS } from '@/lib/email/transporter'

interface ApproverEmailPayload {
  to:            string
  approverName:  string
  employeeName:  string
  employeeCode:  string
  evaluatorName: string
  period:        30 | 60 | 90
  approverToken: string
  baseUrl:       string
}

const PERIOD_LABEL: Record<number, string> = {
  30: 'One Month (30-Day)',
  60: 'Two Month (60-Day)',
  90: 'Three Month (90-Day)',
}

export async function sendApproverEmail(payload: ApproverEmailPayload) {
  const transporter = createTransporter()


  const approveUrl = `${payload.baseUrl}/approve/${payload.approverToken}`
  console.log('[Approver Email] FROM address:', FROM_ADDRESS)

  await transporter.sendMail({
    from:    FROM_ADDRESS,
    to:      payload.to,
    cc:      CC_ADDRESS,
    subject: `Action Required: Review ${payload.employeeName}'s ${PERIOD_LABEL[payload.period]} Evaluation`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto;">
        <div style="background: #1e3a5f; color: white; padding: 20px 24px; border-radius: 8px 8px 0 0;">
          <h2 style="margin: 0; font-size: 18px;">Evaluation Awaiting Your Approval</h2>
        </div>
        <div style="border: 1px solid #e2e8f0; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
          <p style="color: #374151; font-size: 14px;">Hi ${payload.approverName},</p>
          <p style="color: #374151; font-size: 14px;">
            <strong>${payload.evaluatorName}</strong> has submitted the
            <strong>${PERIOD_LABEL[payload.period]} Evaluation</strong> for
            <strong>${payload.employeeName}</strong> (${payload.employeeCode}).
          </p>
          <p style="color: #374151; font-size: 14px;">
            Please review the evaluation summary and add your comments.
          </p>
          <div style="text-align: center; margin: 28px 0;">
            <a href="${approveUrl}"
              style="background: #1e3a5f; color: white; padding: 12px 32px;
                border-radius: 6px; text-decoration: none; font-weight: bold;
                font-size: 14px; display: inline-block;">
              Review &amp; Approve Evaluation
            </a>
          </div>
          <p style="color: #94a3b8; font-size: 12px; border-top: 1px solid #f1f5f9; padding-top: 16px;">
            This link is unique to you. Do not share it.
          </p>
        </div>
      </div>
    `,
  })
}