import { formatDate } from '@/lib/utils/dateUtils'
import { getScore, computeAverage, averageLabel } from '@/lib/utils/scoreUtils'

interface Evaluator {
  name:  string
  email: string
}

interface ParameterScore {
  parameter: string
  rating:    string
  remark:    string
}

interface ApprovalEntry {
  approverName:     string
  approverEmail:    string
  approverComments: string
  approvedAt:       string
}

interface Evaluation {
  period:            30 | 60 | 90
  status:            'pending' | 'submitted' | 'approved'
  submittedAt?:      string
  reviewDate?:       string
  evaluatorEmail:    string
  scores:            ParameterScore[]
  decision?:         'continue_probation' | 'discontinue_services'
  approvedAt?:       string
  approverComments?: string
  approvals?:        ApprovalEntry[]   // ← NEW
  employeeFeedback?:            string
  employeeFeedbackSubmittedAt?: string
}

const RATING_30_60: Record<string, { label: string; color: string; bg: string }> = {
  below_average:       { label: 'Below Average',       color: 'text-red-700',    bg: 'bg-red-100'    },
  needs_improvement:   { label: 'Needs Improvement',   color: 'text-orange-700', bg: 'bg-orange-100' },
  meets_expectation:   { label: 'Meets Expectation',   color: 'text-blue-700',   bg: 'bg-blue-100'   },
  exceeds_expectation: { label: 'Exceeds Expectation', color: 'text-green-700',  bg: 'bg-green-100'  },
}

const RATING_90: Record<string, { label: string; color: string; bg: string }> = {
  BA: { label: 'Below Average',       color: 'text-red-700',    bg: 'bg-red-100'    },
  BE: { label: 'Below Expectation',   color: 'text-orange-700', bg: 'bg-orange-100' },
  ME: { label: 'Meets Expectation',   color: 'text-blue-700',   bg: 'bg-blue-100'   },
  EE: { label: 'Exceeds Expectation', color: 'text-green-700',  bg: 'bg-green-100'  },
}

const PERIOD_90_META: Record<string, { whatEvaluated: string; purpose: string }> = {
  'Delivery at Role Level': {
    whatEvaluated: 'Output compared to role expectations and experience level',
    purpose:       'Confirms whether the candidate is delivering what was hired for',
  },
  'Ownership & Accountability': {
    whatEvaluated: 'Responsibility for tasks, follow-through, dependability',
    purpose:       'Determines maturity and reliability in role execution',
  },
  'Quality & Process Discipline': {
    whatEvaluated: 'Accuracy, SOP adherence, rework, compliance',
    purpose:       'Ensures output meets lab quality and regulatory standards',
  },
  'Problem Handling & Initiative': {
    whatEvaluated: 'Ability to resolve issues and take corrective action',
    purpose:       'Assesses value addition beyond routine execution',
  },
}

const HEADER_COLOR: Record<number, string> = {
  30: 'bg-blue-600',
  60: 'bg-purple-600',
  90: 'bg-green-700',
}

const PERIOD_TITLE: Record<number, string> = {
  30: 'One Month Evaluation',
  60: 'Second Month Evaluation',
  90: 'Third Month Evaluation',
}

// ── Helper: render a 30/60-day score table ────────────────────────
function ScoreTable30_60({ scores, period }: { scores: ParameterScore[], period: number }) {
  const avg = computeAverage(period, scores)
  const avgMeta = avg !== null ? averageLabel(avg) : null

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-100">
            <th className="text-left px-5 py-3 font-semibold text-gray-600 w-56">Parameter</th>
            {Object.values(RATING_30_60).map(r => (
              <th key={r.label} className="text-center px-4 py-3 font-semibold text-gray-600 text-xs">
                {r.label}
              </th>
            ))}
            <th className="text-center px-4 py-3 font-semibold text-gray-600 text-xs">Score</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600">Remarks</th>
          </tr>
        </thead>
        <tbody>
          {scores.map((score, i) => {
            const s = getScore(period, score.rating)
            return (
              <tr key={i} className={`border-b border-gray-50 ${i % 2 === 0 ? '' : 'bg-gray-50/50'}`}>
                <td className="px-5 py-3 font-medium text-gray-800">{score.parameter}</td>
                {Object.keys(RATING_30_60).map(r => (
                  <td key={r} className="px-4 py-3 text-center">
                    {score.rating === r ? (
                      <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full font-bold text-xs ${RATING_30_60[r].bg} ${RATING_30_60[r].color}`}>
                        ✓
                      </span>
                    ) : (
                      <span className="inline-block w-7 h-7 rounded-full border-2 border-gray-200" />
                    )}
                  </td>
                ))}
                {/* Score */}
                <td className="px-4 py-3 text-center">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gray-100 font-bold text-sm text-gray-700">
                    {s ?? '—'}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500 text-xs">{score.remark || '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {/* Average row */}
      {avgMeta && avg !== null && (
        <div className="flex items-center justify-end gap-3 px-5 py-3 border-t border-gray-100 bg-gray-50/60">
          <span className="text-xs text-gray-500 font-medium">Average Score</span>
          <span className={`text-sm font-bold px-3 py-1 rounded-full ${avgMeta.bg} ${avgMeta.color}`}>
            {avg.toFixed(2)} / 4.00 — {avgMeta.label}
          </span>
        </div>
      )}
    </div>
  )
}

// ── Helper: render a 90-day score table ──────────────────────────
function ScoreTable90({ scores }: { scores: ParameterScore[] }) {
  const avg = computeAverage(90, scores)
  const avgMeta = avg !== null ? averageLabel(avg) : null

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-100">
            <th className="text-left px-5 py-3 font-semibold text-gray-600 w-44">Parameter</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600 w-52">What Evaluated</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600 w-52">Purpose</th>
            <th className="text-center px-4 py-3 font-semibold text-gray-600">Rating</th>
            <th className="text-center px-4 py-3 font-semibold text-gray-600 text-xs">Score</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600">Remarks</th>
          </tr>
        </thead>
        <tbody>
          {scores.map((score, i) => {
            const meta   = PERIOD_90_META[score.parameter]
            const rating = RATING_90[score.rating]
            const s      = getScore(90, score.rating)
            return (
              <tr key={i} className={`border-b border-gray-50 ${i % 2 === 0 ? '' : 'bg-gray-50/50'}`}>
                <td className="px-5 py-3 font-semibold text-gray-800 leading-snug">{score.parameter}</td>
                <td className="px-4 py-3 text-xs text-gray-500 leading-relaxed">{meta?.whatEvaluated ?? '—'}</td>
                <td className="px-4 py-3 text-xs text-gray-500 leading-relaxed">{meta?.purpose ?? '—'}</td>
                <td className="px-4 py-3 text-center">
                  {rating ? (
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${rating.bg} ${rating.color}`}>
                      {score.rating} — {rating.label}
                    </span>
                  ) : <span className="text-gray-400 text-xs">—</span>}
                </td>
                {/* Score */}
                <td className="px-4 py-3 text-center">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gray-100 font-bold text-sm text-gray-700">
                    {s ?? '—'}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500 text-xs">{score.remark || '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {/* Average row */}
      {avgMeta && avg !== null && (
        <div className="flex items-center justify-end gap-3 px-5 py-3 border-t border-gray-100 bg-gray-50/60">
          <span className="text-xs text-gray-500 font-medium">Average Score</span>
          <span className={`text-sm font-bold px-3 py-1 rounded-full ${avgMeta.bg} ${avgMeta.color}`}>
            {avg.toFixed(2)} / 4.00 — {avgMeta.label}
          </span>
        </div>
      )}
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────
export default function EvaluationSummary({
  evaluations,
  evaluators = [],
}: {
  evaluations: Evaluation[]
  evaluators:  Evaluator[]
}) {
  const submitted = evaluations.filter(
  e => e.status === 'submitted' || e.status === 'approved'
)

  if (submitted.length === 0) {
    return (
      <div className="card text-center py-10 text-gray-400">
        <p className="text-3xl mb-2">📋</p>
        <p className="text-sm">No evaluations submitted yet.</p>
      </div>
    )
  }

  // Build email → name lookup map
  const nameMap: Record<string, string> = {}
  evaluators.forEach(ev => { nameMap[ev.email.toLowerCase()] = ev.name })

  // Group evaluations by evaluatorEmail
  const grouped: Record<string, Evaluation[]> = {}
  for (const ev of submitted) {
    const key = ev.evaluatorEmail.toLowerCase()
    if (!grouped[key]) grouped[key] = []
    grouped[key].push(ev)
  }

  // Sort within each group by period
  for (const key of Object.keys(grouped)) {
    grouped[key].sort((a, b) => a.period - b.period)
  }

  return (
    <div className="space-y-8">
      {Object.entries(grouped).map(([email, evs]) => {
        const evaluatorName = nameMap[email] || email

        return (
          <div key={email}>
            {/* ── Evaluator Header ── */}
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center text-sm font-bold text-gray-600 flex-shrink-0">
                {evaluatorName.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-semibold text-gray-900">{evaluatorName}</p>
                <p className="text-xs text-gray-400">{email}</p>
              </div>
              <span className="ml-auto text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
  {evs.length} evaluation{evs.length !== 1 ? 's' : ''}
  {' · '}{evs.filter(e => e.status === 'approved').length} approved
</span>
            </div>

            {/* ── Evaluations for this evaluator ── */}
            <div className="space-y-4 pl-12">
              {evs.map((ev, idx) => {
                const is90        = ev.period === 90
                const headerColor = HEADER_COLOR[ev.period] ?? 'bg-gray-600'

                return (
                  <div key={idx} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

                    {/* Period header */}
                    <div className={`${headerColor} text-white px-5 py-3 flex items-center justify-between`}>
  <div className="flex items-center gap-2">
    <p className="font-semibold text-sm">{PERIOD_TITLE[ev.period]}</p>
    {ev.status === 'approved' ? (
      <span className="text-xs font-semibold bg-white/20 px-2 py-0.5 rounded-full">
        ✓ Approved
      </span>
    ) : (
      <span className="text-xs font-semibold bg-white/10 px-2 py-0.5 rounded-full">
        ⏳ Awaiting Approval
      </span>
    )}
  </div>
  <div className="text-right text-xs opacity-75 space-y-0.5">
    {ev.reviewDate  && <p>Review: {formatDate(ev.reviewDate)}</p>}
    {ev.submittedAt && <p>Submitted: {formatDate(ev.submittedAt)}</p>}
  </div>
</div>

                    {/* Score table */}
                    {ev.scores?.length > 0 ? (
                      is90
                        ? <ScoreTable90     scores={ev.scores} />
                        : <ScoreTable30_60  scores={ev.scores} period={ev.period} />
                    ) : (
                      <p className="px-6 py-4 text-sm text-gray-400 text-center">No score data.</p>
                    )}

                    {/* ── Approver Comments ── */}
                    {/* ── Approver Comments (sequential, all approvers) ── */}
{(() => {
  // Prefer the new approvals[] array; fall back to legacy single field
  const entries: ApprovalEntry[] =
    ev.approvals && ev.approvals.length > 0
      ? ev.approvals
      : ev.approverComments
        ? [{ approverName: 'Approver', approverEmail: '', approverComments: ev.approverComments, approvedAt: ev.approvedAt ?? '' }]
        : []

  if (entries.length === 0 && ev.status !== 'approved') return null

  return (
    <div className="border-t border-gray-100 px-5 py-4 bg-orange-50/50 space-y-3">
      {entries.length > 0 ? (
        entries.map((entry, i) => (
          <div key={i} className="flex items-start gap-2">
            <div className="w-6 h-6 rounded-full bg-orange-200 flex items-center justify-center text-xs font-bold text-orange-700 shrink-0 mt-0.5">
              {i + 1}
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-orange-700 mb-0.5">
                {entry.approverName}
                {entry.approvedAt && (
                  <span className="ml-2 font-normal text-gray-400">
                    · {formatDate(entry.approvedAt)}
                  </span>
                )}
              </p>
              {entry.approverEmail && (
                <p className="text-xs text-gray-400 mb-1">{entry.approverEmail}</p>
              )}
              <p className="text-sm text-gray-700 leading-relaxed">
                {entry.approverComments}
              </p>
            </div>
          </div>
        ))
      ) : (
        <div className="flex items-start gap-2">
          <span className="text-orange-300 mt-0.5">⏳</span>
          <p className="text-sm text-gray-400 italic">Awaiting approver comments.</p>
        </div>
      )}

      {/* ── Employee Feedback ── */}
      {ev.employeeFeedback && (
        <div className="border-t border-orange-100 pt-3">
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <p className="text-xs font-semibold text-blue-700 mb-1">
                Employee Feedback
                {ev.employeeFeedbackSubmittedAt && (
                  <span className="ml-2 font-normal text-gray-400">
                    · {formatDate(ev.employeeFeedbackSubmittedAt)}
                  </span>
                )}
              </p>
              <p className="text-sm text-gray-700 leading-relaxed">
                {ev.employeeFeedback}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
})()}

                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}