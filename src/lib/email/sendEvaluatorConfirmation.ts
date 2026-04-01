
import { getScore, computeAverage, averageLabel } from '@/lib/utils/scoreUtils'
import { createTransporter, FROM_ADDRESS, CC_ADDRESS } from '@/lib/email/transporter'

const PERIOD_LABEL: Record<number, string> = {
  30: '30-Day (One Month)',
  60: '60-Day (Second Month)',
  90: '90-Day (Third Month)',
}

const RATING_LABELS_30_60: Record<string, string> = {
  below_average:       'Below Average',
  needs_improvement:   'Needs Improvement',
  meets_expectation:   'Meets Expectation',
  exceeds_expectation: 'Exceeds Expectation',
}

const RATING_LABELS_90: Record<string, string> = {
  BA: 'Below Average',
  BE: 'Below Expectation',
  ME: 'Meets Expectation',
  EE: 'Exceeds Expectation',
}

interface Score {
  parameter: string
  rating:    string
  remark:    string
}

interface Payload {
  to:            string
  evaluatorName: string
  employeeName:  string
  employeeCode:  string
  period:        30 | 60 | 90
  scores:        Score[]
  submittedAt:   Date
}

function getRatingLabel(period: number, rating: string): string {
  return period === 90
    ? (RATING_LABELS_90[rating] ?? rating)
    : (RATING_LABELS_30_60[rating] ?? rating)
}

function buildScoreRows(period: number, scores: Score[]): string {
  const rows = scores.map(s => {
    const label     = getRatingLabel(period, s.rating)
    const numeric   = getScore(period, s.rating)
    const ratingColor =
      s.rating === 'exceeds_expectation' || s.rating === 'EE' ? '#15803d' :
      s.rating === 'meets_expectation'   || s.rating === 'ME' ? '#1d4ed8' :
      s.rating === 'needs_improvement'   || s.rating === 'BE' ? '#c2410c' :
      '#b91c1c'
    return `
      <tr style="border-bottom:1px solid #f3f4f6;">
        <td style="padding:10px 14px;font-size:13px;color:#374151;font-weight:500;">${s.parameter}</td>
        <td style="padding:10px 14px;font-size:13px;font-weight:600;color:${ratingColor};">${label}</td>
        <td style="padding:10px 14px;font-size:13px;font-weight:700;color:#374151;text-align:center;">${numeric ?? '—'}</td>
        <td style="padding:10px 14px;font-size:12px;color:#6b7280;">${s.remark || '—'}</td>
      </tr>`
  }).join('')

  // Average row
  const avg = computeAverage(period, scores)
  const avgMeta = avg !== null ? averageLabel(avg) : null
  const avgRow = avg !== null && avgMeta ? `
    <tr style="background:#f8fafc;border-top:2px solid #e5e7eb;">
      <td colspan="2" style="padding:12px 14px;font-size:13px;font-weight:600;color:#374151;text-align:right;">
        Average Score
      </td>
      <td style="padding:12px 14px;font-size:14px;font-weight:700;color:#374151;text-align:center;">
        ${avg.toFixed(2)}
      </td>
      <td style="padding:12px 14px;font-size:12px;font-weight:600;color:#374151;">
        / 4.00 — ${avgMeta.label}
      </td>
    </tr>` : ''

  return rows + avgRow
}

export async function sendEvaluatorConfirmation(payload: Payload) {
  const transporter = createTransporter()

  const submittedDate = payload.submittedAt.toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })

  const html = `
  <!DOCTYPE html>
  <html>
  <body style="margin:0;padding:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
    <div style="max-width:620px;margin:32px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.08);">

      <!-- Header -->
      <div style="background:#1e40af;padding:28px 32px;">
        <p style="margin:0;font-size:11px;color:#93c5fd;letter-spacing:1px;text-transform:uppercase;">
          Evaluation Confirmation
        </p>
        <h1 style="margin:6px 0 0;font-size:22px;font-weight:700;color:#fff;">
          ${PERIOD_LABEL[payload.period]} Submitted
        </h1>
      </div>

      <!-- Body -->
      <div style="padding:28px 32px;">
        <p style="font-size:15px;color:#374151;margin:0 0 4px;">
          Hi <strong>${payload.evaluatorName}</strong>,
        </p>
        <p style="font-size:14px;color:#6b7280;margin:0 0 24px;">
          Your <strong>${PERIOD_LABEL[payload.period]} Evaluation</strong> for
          <strong>${payload.employeeName}</strong> (${payload.employeeCode})
          has been successfully submitted on <strong>${submittedDate}</strong>.
        </p>

        <!-- Score table -->
        <div style="border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;margin-bottom:24px;">
          <table style="width:100%;border-collapse:collapse;">
            <thead>
              <tr style="background:#f8fafc;">
                <th style="text-align:left;padding:10px 14px;font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;font-weight:600;">
                  Parameter
                </th>
                <th style="text-align:left;padding:10px 14px;font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;font-weight:600;">
                  Rating
                </th>
                <th style="text-align:left;padding:10px 14px;font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;font-weight:600;">
                  Score
                </th>
                <th style="text-align:left;padding:10px 14px;font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;font-weight:600;">
                  Remarks
                </th>
              </tr>
            </thead>
            <tbody>
              ${buildScoreRows(payload.period, payload.scores)}
            </tbody>
          </table>
        </div>

        <p style="font-size:13px;color:#9ca3af;margin:0;">
          This is a copy of your submission for your records. No further action is required from you.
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
    subject: `Evaluation Submitted — ${payload.employeeName} · ${PERIOD_LABEL[payload.period]}`,
    html,
  })
}