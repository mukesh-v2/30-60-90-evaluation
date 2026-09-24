import { createTransporter, resolveCc, LOGO_ATTACHMENT } from './transporter'
import { getScore, computeAverage, averageLabel } from '@/lib/utils/scoreUtils'

type Decision = 'continue_probation' | 'discontinue_services' | 'exceeds_expectations'

interface Score {
  parameter: string
  rating:    string
  remark:    string
}

interface ApprovalEntry {
  approverName:     string
  approverEmail?:   string
  approverComments: string
  approvedAt?:      string
}

interface EvaluationSummary {
  period:                       30 | 60 | 90 | 180
  evaluatorName:                string
  approvals?:                   ApprovalEntry[]   // ← replaces approverName + approverComments
  scores:                       Score[]
  employeeFeedback?:            string
  employeeFeedbackSubmittedAt?: string
}

interface Payload {
  employeeName:  string
  employeeEmail: string
  employeeCode:  string
  department:    string
  designation:   string
  hrDecision:    Decision
  hrRemarks?:    string
  evaluations:   EvaluationSummary[]
}

// ── Rating label maps ────────────────────────────────────────────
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

const PERIOD_LABEL: Record<number, string> = {
  30:  '30-Day (One Month)',
  60:  '60-Day (Second Month)',
  90:  '90-Day (Third Month)',
  180: '6-Month (180-Day)',
}

const PERIOD_HEADER_BG: Record<number, string> = {
  30:  '#1e40af',
  60:  '#7e22ce',
  90:  '#15803d',
  180: '#0f766e',
}

// ── HR Decision display config ───────────────────────────────────
const DECISION_CONFIG: Record<Decision, { label: string; icon: string; bg: string; border: string; color: string }> = {
    exceeds_expectations: {
      label:  'Exceeds Expectations',
      icon:   '★',
      bg:     '#faf5ff',   // purple-50
      border: '#a855f7',   // purple-500
      color:  '#6b21a8',   // purple-800
    },
    continue_probation: {
      label:  'Continue Probation',
      icon:   '✓',
      bg:     '#f0fdf4',   // green-50
      border: '#16a34a',   // green-600
      color:  '#15803d',   // green-700
    },
    discontinue_services: {
      label:  'Discontinue Services',
      icon:   '✗',
      bg:     '#fef2f2',   // red-50
      border: '#dc2626',   // red-600
      color:  '#b91c1c',   // red-700
    },
  }

function getRatingColor(rating: string): string {
  if (['exceeds_expectation', 'EE'].includes(rating)) return '#15803d'
  if (['meets_expectation',   'ME'].includes(rating)) return '#1d4ed8'
  if (['needs_improvement',   'BE'].includes(rating)) return '#c2410c'
  return '#b91c1c'
}

function getRatingLabel(period: number, rating: string): string {
  return period === 90
    ? (RATING_LABELS_90[rating]    ?? rating)
    : (RATING_LABELS_30_60[rating] ?? rating)
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

// ── Build one evaluation period block ───────────────────────────
function buildEvaluationBlock(ev: EvaluationSummary): string {
  const avg     = computeAverage(ev.period, ev.scores)
  const avgMeta = avg !== null ? averageLabel(avg) : null

  const rows = ev.scores.map(s => {
    const label   = getRatingLabel(ev.period, s.rating)
    const numeric = getScore(ev.period, s.rating)
    const color   = getRatingColor(s.rating)
    return `
      <tr style="border-bottom:1px solid #f3f4f6;">
        <td style="padding:10px 14px;font-size:13px;color:#374151;font-weight:500;">${s.parameter}</td>
        <td style="padding:10px 14px;font-size:13px;font-weight:600;color:${color};">${label}</td>
        <td style="padding:10px 14px;font-size:13px;font-weight:700;color:#374151;text-align:center;">${numeric ?? '—'}</td>
        <td style="padding:10px 14px;font-size:12px;color:#6b7280;">${s.remark || '—'}</td>
      </tr>`
  }).join('')

  const avgRow = avg !== null && avgMeta ? `
    <tr style="background:#f8fafc;border-top:2px solid #e5e7eb;">
      <td colspan="2" style="padding:12px 14px;font-size:13px;font-weight:600;
                              color:#374151;text-align:right;">Average Score</td>
      <td style="padding:12px 14px;font-size:14px;font-weight:700;
                 color:#374151;text-align:center;">${avg.toFixed(2)}</td>
      <td style="padding:12px 14px;font-size:12px;font-weight:600;
                 color:#374151;">/ 4.00 — ${avgMeta.label}</td>
    </tr>` : ''

  // Approver row — now shows approver name
  const approvals = ev.approvals && ev.approvals.length > 0 ? ev.approvals : []
const approverRow = approvals.length > 0 ? approvals.map((entry, i) => `
  <tr style="background:#fff7ed;border-top:1px solid #fed7aa;">
    <td colspan="4" style="padding:12px 14px;">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td>
            <span style="font-size:11px;font-weight:700;color:#c2410c;letter-spacing:0.4px;">
              Approver ${i + 1} Comments
            </span>
            <span style="font-size:11px;color:#9a3412;margin-left:4px;">
              — ${entry.approverName}
            </span>
            ${entry.approvedAt ? `
            <span style="font-size:11px;color:#d97706;margin-left:6px;">
              · ${new Date(entry.approvedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </span>` : ''}
          </td>
        </tr>
        <tr>
          <td style="padding-top:4px;">
            <span style="font-size:13px;color:#374151;line-height:1.6;">
              ${entry.approverComments || '<em style="color:#9ca3af;">No comments provided.</em>'}
            </span>
          </td>
        </tr>
      </table>
    </td>
  </tr>`).join('') : ''

  // Employee feedback row
  const feedbackRow = ev.employeeFeedback ? `
    <tr style="background:#eff6ff;border-top:1px solid #bfdbfe;">
      <td colspan="4" style="padding:12px 14px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td>
              <span style="font-size:11px;font-weight:700;color:#1d4ed8;
                           text-transform:camelcase;letter-spacing:0.4px;">
                Employee Feedback
              </span>
              ${ev.employeeFeedbackSubmittedAt ? `
              <span style="font-size:11px;color:#3b82f6;margin-left:4px;">
                — ${formatDate(ev.employeeFeedbackSubmittedAt)}
              </span>` : ''}
            </td>
          </tr>
          <tr>
            <td style="padding-top:4px;">
              <span style="font-size:13px;color:#374151;line-height:1.6;
                           white-space:pre-wrap;">${ev.employeeFeedback}</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>` : ''

  return `
    <table width="100%" cellpadding="0" cellspacing="0"
      style="border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;margin-bottom:20px;">

      <!-- Period header -->
      <tr>
        <td colspan="4" style="background:${PERIOD_HEADER_BG[ev.period]};padding:10px 14px;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td>
                <span style="font-size:13px;font-weight:700;color:#ffffff;">
                  ${PERIOD_LABEL[ev.period]}
                </span>
              </td>
              <td style="text-align:right;">
                <span style="font-size:11px;color:rgba(255,255,255,0.75);">
                  Evaluated by ${ev.evaluatorName}
                </span>
              </td>
            </tr>
          </table>
        </td>
      </tr>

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
        ${rows}
        ${avgRow}
        ${approverRow}
        ${feedbackRow}
      </tbody>
    </table>`
}

export async function sendHRDecisionEmail(payload: Payload) {
  const transporter = createTransporter()

  const isExceeds = payload.hrDecision === 'exceeds_expectations'
  const decisionCfg = DECISION_CONFIG[payload.hrDecision]

  const subject = isExceeds
    ? 'Congratulations on Exceeding Expectations – eSTEP 90-Day Evaluation'
    : 'Your eSTEP Evaluation Summary'

  const headingBg = isExceeds
  ? 'linear-gradient(135deg,#6b21a8 0%,#a855f7 100%)'   // purple gradient
  : 'linear-gradient(135deg,#2b57a5 0%,#60ae56 100%)'

  const bannerLabel = isExceeds
    ? '🏆 Outstanding Achievement — 90-Day eSTEP Evaluation'
    : 'eSTEP Evaluation Complete — 90-Day Summary'

  const bodyHtml = isExceeds ? `
    <p style="font-size:16px;color:#1e293b;margin:0 0 20px;">
      Hi <strong>${payload.employeeName}</strong>,
    </p>
    <p style="font-size:14px;color:#374151;line-height:1.8;margin:0 0 24px;">
      Congratulations on successfully completing your 90-day eSTEP journey —
      and on <strong>exceeding expectations!</strong>
    </p>
    <table width="100%" cellpadding="0" cellspacing="0"
      style="background:#fefce8;border:1px solid #fde68a;
             border-left:4px solid #ca8a04;border-radius:0 8px 8px 0;margin:0 0 28px;">
      <tr><td style="padding:18px 22px;">
        <p style="font-size:14px;color:#374151;line-height:1.8;margin:0;">
          Your evaluation summary is below, highlighting your outstanding contributions,
          growth, and impact. Your commitment to excellence truly reflects our core values.
        </p>
      </td></tr>
    </table>
  ` : `
    <p style="font-size:16px;color:#1e293b;margin:0 0 20px;">
      Hi <strong>${payload.employeeName}</strong>,
    </p>
    <p style="font-size:14px;color:#374151;line-height:1.8;margin:0 0 24px;">
      Congratulations on completing your <strong>90-day eSTEP journey</strong>.
    </p>
    <table width="100%" cellpadding="0" cellspacing="0"
      style="background:#f0fdf4;border:1px solid #bbf7d0;
             border-left:4px solid #60ae56;border-radius:0 8px 8px 0;margin:0 0 28px;">
      <tr><td style="padding:18px 22px;">
        <p style="font-size:14px;color:#374151;line-height:1.8;margin:0;">
          Please find your evaluation summary below. This reflects your progress
          and areas of continued growth as you move forward.
        </p>
      </td></tr>
    </table>
  `

  // ── HR Decision badge ─────────────────────────────────────────
  const hrDecisionHtml = `
    <table width="100%" cellpadding="0" cellspacing="0"
      style="background:${decisionCfg.bg};border:1px solid ${decisionCfg.border};
             border-radius:10px;margin:0 0 28px;">
      <tr><td style="padding:16px 20px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td>
              <p style="font-size:11px;font-weight:700;color:${decisionCfg.color};
                         text-transform:camelcase;letter-spacing:0.5px;margin:0 0 6px;">
                HR Decision
              </p>
              <p style="font-size:16px;font-weight:700;color:${decisionCfg.color};margin:0;">
                ${decisionCfg.icon} ${decisionCfg.label}
              </p>
            </td>
          </tr>
          ${payload.hrRemarks ? `
          <tr>
            <td style="padding-top:10px;border-top:1px solid ${decisionCfg.border};margin-top:10px;">
              <p style="font-size:11px;font-weight:700;color:${decisionCfg.color};
                         text-transform:camelcase;letter-spacing:0.4px;margin:10px 0 4px 0;">
                HR Remarks
              </p>
              <p style="font-size:13px;color:#374151;line-height:1.7;margin:0;">
                ${payload.hrRemarks}
              </p>
            </td>
          </tr>` : ''}
        </table>
      </td></tr>
    </table>`

  const sortedEvals = [...payload.evaluations].sort((a, b) => a.period - b.period)
  const evaluationBlocksHtml = sortedEvals.map(buildEvaluationBlock).join('')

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

    <table width="620" cellpadding="0" cellspacing="0"
      style="background:#ffffff;border-radius:12px;overflow:hidden;
             box-shadow:0 2px 16px rgba(0,0,0,0.10);">

      <!-- Banner -->
      <tr>
        <td style="background:${headingBg};padding:18px 40px;text-align:center;">
          <p style="margin:0;font-size:14px;font-weight:700;color:#2b57a5;
                     letter-spacing:1px;text-transform:camelcase;">
            ${bannerLabel}
          </p>
        </td>
      </tr>

      <!-- Body -->
      <tr>
        <td style="padding:36px 40px;">

          ${bodyHtml}

          <!-- Employee info strip -->
          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin:0 0 28px;">
            <tr><td style="padding:16px 24px;">
              <p style="font-size:12px;font-weight:700;color:#64748b;margin:0 0 10px;
                         text-transform:camelcase;letter-spacing:0.5px;">Your Details</p>
              <table cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-size:13px;color:#64748b;padding:3px 16px 3px 0;white-space:nowrap;">Employee Code</td>
                  <td style="font-size:13px;color:#1e293b;font-weight:600;">${payload.employeeCode}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#64748b;padding:3px 16px 3px 0;">Department</td>
                  <td style="font-size:13px;color:#1e293b;font-weight:600;">${payload.department}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#64748b;padding:3px 16px 3px 0;">Designation</td>
                  <td style="font-size:13px;color:#1e293b;font-weight:600;">${payload.designation}</td>
                </tr>
              </table>
            </td></tr>
          </table>

          <!-- HR Decision badge -->
          ${hrDecisionHtml}

          <!-- Evaluation summary heading -->
          <p style="font-size:13px;font-weight:700;color:#374151;margin:0 0 14px;
                     text-transform:camelcase;letter-spacing:0.5px;
                     border-bottom:2px solid #e2e8f0;padding-bottom:8px;">
            📋 Evaluation Summary
          </p>

          <!-- All period blocks -->
          ${evaluationBlocksHtml}

          <!-- Sign-off -->
          <p style="font-size:14px;color:#374151;margin:28px 0 4px 0;">Warm regards,</p>
          <p style="font-size:14px;color:#2b57a5;font-weight:700;margin:0;">Gayathri Rao</p>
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
    to:      payload.employeeEmail,
    cc:      resolveCc(payload.evaluations.some(e => e.period === 180) ? 180 : undefined),
    subject,
    html,
    attachments: [LOGO_ATTACHMENT],
  })
}