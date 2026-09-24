import { getScore, computeAverage, averageLabel, averageLabel180 } from '@/lib/utils/scoreUtils'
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
  period:        30 | 60 | 90 | 180
  scores:        Score[]
  submittedAt:   Date
}

function getRatingLabel(period: number, rating: string): string {
  return period === 90
    ? (RATING_LABELS_90[rating] ?? rating)
    : (RATING_LABELS_30_60[rating] ?? rating)
}

function getRatingColor(rating: string): string {
  if (['exceeds_expectation', 'EE'].includes(rating)) return '#15803d'
  if (['meets_expectation',   'ME'].includes(rating)) return '#1d4ed8'
  if (['needs_improvement',   'BE'].includes(rating)) return '#c2410c'
  return '#b91c1c'
}

function buildScoreRows(period: number, scores: Score[]): string {
  const rows = scores.map(s => {
    const label   = getRatingLabel(period, s.rating)
    const numeric = getScore(period, s.rating)
    const color   = getRatingColor(s.rating)
    return `
      <tr style="border-bottom:1px solid #f3f4f6;">
        <td style="padding:10px 14px;font-size:13px;color:#374151;font-weight:500;">${s.parameter}</td>
        <td style="padding:10px 14px;font-size:13px;font-weight:600;color:${color};">${label}</td>
        <td style="padding:10px 14px;font-size:13px;font-weight:700;color:#374151;text-align:center;">${numeric ?? '—'}</td>
        <td style="padding:10px 14px;font-size:12px;color:#6b7280;">${s.remark || '—'}</td>
      </tr>`
  }).join('')

  const avg     = computeAverage(period, scores)
  const avgMeta = avg !== null ? (period === 180 ? averageLabel180(avg) : averageLabel(avg)) : null
  const avgRow  = avg !== null && avgMeta ? `
    <tr style="background:#f8fafc;border-top:2px solid #e5e7eb;">
      <td colspan="2" style="padding:12px 14px;font-size:13px;font-weight:600;
                              color:#374151;text-align:right;">Average Score</td>
      <td style="padding:12px 14px;font-size:14px;font-weight:700;
                 color:#374151;text-align:center;">${avg.toFixed(2)}</td>
      <td style="padding:12px 14px;font-size:12px;font-weight:600;
                 color:#374151;">/ 4.00 — ${avgMeta.label}</td>
    </tr>` : ''

  return rows + avgRow
}

export async function sendEvaluatorConfirmation(payload: Payload) {
  const transporter = createTransporter()
  const pc = PERIOD_COLOR[payload.period]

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
  <title>Evaluation Submitted — ${PERIOD_LABEL[payload.period]}</title>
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
            ${PERIOD_LABEL[payload.period]} — Evaluation Submitted
          </p>
        </td>
      </tr>

      <!-- Body -->
      <tr>
        <td style="padding:36px 40px;">

          <p style="font-size:16px;color:#1e293b;margin:0 0 16px;">
            Hi <strong>${payload.evaluatorName}</strong>,
          </p>

          <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 24px;">
            Your <strong>${PERIOD_LABEL[payload.period]} Evaluation</strong> for
            <strong>${payload.employeeName}</strong> (${payload.employeeCode})
            has been successfully submitted on <strong>${submittedDate}</strong>.
            It has been forwarded to the approver for review.
          </p>

          <!-- Submission details -->
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:${pc.bg};border:1px solid ${pc.border};
                   border-left:4px solid ${pc.accent};border-radius:0 8px 8px 0;margin:0 0 28px;">
            <tr><td style="padding:16px 24px;">
              <p style="font-size:13px;font-weight:700;color:${pc.label};margin:0 0 12px;
                         letter-spacing:0.5px;">Submission Details</p>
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
                  <td style="font-size:13px;color:#64748b;padding:3px 16px 3px 0;">Evaluation Period</td>
                  <td style="font-size:13px;color:#1e293b;font-weight:600;">${PERIOD_LABEL[payload.period]}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#64748b;padding:3px 16px 3px 0;">Submitted On</td>
                  <td style="font-size:13px;color:#1e293b;font-weight:600;">${submittedDate}</td>
                </tr>
              </table>
            </td></tr>
          </table>

          <!-- Score table heading -->
          <p style="font-size:13px;font-weight:700;color:#374151;margin:0 0 12px;
                     text-transform:camelcase;letter-spacing:0.5px;
                     border-bottom:2px solid #e2e8f0;padding-bottom:8px;">
            Your Submitted Scores
          </p>

          <!-- Score table -->
          <table width="100%" cellpadding="0" cellspacing="0"
            style="border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;margin:0 0 28px;">

            <!-- Column headers -->
            <tr style="background:#f8fafc;border-bottom:1px solid #e5e7eb;">
              <th style="text-align:left;padding:9px 14px;font-size:11px;color:#6b7280;
                         text-transform:camelcase;letter-spacing:0.5px;font-weight:600;">Parameter</th>
              <th style="text-align:left;padding:9px 14px;font-size:11px;color:#6b7280;
                         text-transform:camelcase;letter-spacing:0.5px;font-weight:600;">Rating</th>
              <th style="text-align:center;padding:9px 14px;font-size:11px;color:#6b7280;
                         text-transform:camelcase;letter-spacing:0.5px;font-weight:600;">Score</th>
              <th style="text-align:left;padding:9px 14px;font-size:11px;color:#6b7280;
                         text-transform:camelcase;letter-spacing:0.5px;font-weight:600;">Remarks</th>
            </tr>

            <tbody>
              ${buildScoreRows(payload.period, payload.scores)}
            </tbody>
          </table>

          <p style="font-size:13px;color:#94a3b8;margin:0;">
            This is a copy of your submission for your records. No further action is required from you.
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
    subject: `Evaluation Submitted — ${payload.employeeName} · ${PERIOD_LABEL[payload.period]}`,
    html,
    attachments: [LOGO_ATTACHMENT],
  })
}