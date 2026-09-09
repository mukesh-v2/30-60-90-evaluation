import { formatDate } from '@/lib/utils/dateUtils'
import { getScore, computeAverage, averageLabel, averageLabel180 } from '@/lib/utils/scoreUtils'
import { PERIOD_180_PARAMS } from '@/lib/utils/period180Params'
import { GUARDRAIL_180_FIELDS } from '@/lib/utils/guardrail180'
import { EMPLOYEE_FEEDBACK_180_QUESTIONS, employeeFeedback180ScaleLabel } from '@/lib/utils/employeeFeedback180'
import { RECOMMENDATION_180_LABELS } from '@/lib/utils/approverRecommendation180'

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
  additionalResponses?: { recommendation?: string; extensionReason?: string }
}

interface WrittenTest {
  score:      number
  maxScore?:  number
  filePath:   string
  fileName:   string
  uploadedAt: string
}

interface GuardrailItem180 {
  status: 'tick' | 'cross'
  justification?: string
}

interface Guardrail180 {
  integrity:        GuardrailItem180
  safety:           GuardrailItem180
  compliance:       GuardrailItem180
  workplaceConduct: GuardrailItem180
}

interface DevelopmentNotes180 {
  keyStrengths: string
  developmentAreas: string
  supportTraining: string
}

interface EmployeeFeedback180 {
  timelyFeedback:     number
  clearAndSpecific:   number
  clearExpectations:  number
  approachable:       number
  recognisesGrowth:   number
  supportSuggestion?: string
}

interface Evaluation {
  period:            30 | 60 | 90 | 180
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
  employeeFeedback180?:         EmployeeFeedback180
  employeeFeedbackSubmittedAt?: string
  writtenTest?:          WrittenTest
  guardrail180?:         Guardrail180
  developmentNotes180?:  DevelopmentNotes180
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
  30:  'bg-blue-600',
  60:  'bg-purple-600',
  90:  'bg-green-700',
  180: 'bg-teal-700',
}

const PERIOD_TITLE: Record<number, string> = {
  30:  'One Month Evaluation',
  60:  'Second Month Evaluation',
  90:  'Third Month Evaluation',
  180: 'Six Month Evaluation',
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
            <th className="text-center px-4 py-3 font-semibold text-gray-600">Rating</th>
            <th className="text-center px-4 py-3 font-semibold text-gray-600 text-xs">Score</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600">Remarks</th>
          </tr>
        </thead>
        <tbody>
          {scores.map((score, i) => {
            const s      = getScore(period, score.rating)
            const rating = RATING_30_60[score.rating]
            return (
              <tr key={i} className={`border-b border-gray-50 ${i % 2 === 0 ? '' : 'bg-gray-50/50'}`}>
                <td className="px-5 py-3 font-medium text-gray-800">{score.parameter}</td>
                <td className="px-4 py-3 text-center">
                  {rating ? (
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${rating.bg} ${rating.color}`}>
                      {rating.label}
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

// ── Helper: render the 180-day (6-month) score table ──────────────
function ScoreTable180({ scores }: { scores: ParameterScore[] }) {
  const avg = computeAverage(180, scores)
  const avgMeta = avg !== null ? averageLabel180(avg) : null
  const meaningMap: Record<string, string> = Object.fromEntries(
    PERIOD_180_PARAMS.map(p => [p.parameter, p.meaning])
  )

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-100">
            <th className="text-left px-5 py-3 font-semibold text-gray-600 w-44">Parameter</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600 w-52">What it means</th>
            <th className="text-center px-4 py-3 font-semibold text-gray-600">Rating</th>
            <th className="text-center px-4 py-3 font-semibold text-gray-600 text-xs">Score</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600">Remarks</th>
          </tr>
        </thead>
        <tbody>
          {scores.map((score, i) => {
            const s      = getScore(180, score.rating)
            const rating = RATING_30_60[score.rating]
            return (
              <tr key={i} className={`border-b border-gray-50 ${i % 2 === 0 ? '' : 'bg-gray-50/50'}`}>
                <td className="px-5 py-3 font-medium text-gray-800">{score.parameter}</td>
                <td className="px-4 py-3 text-xs text-gray-500 leading-relaxed">{meaningMap[score.parameter] ?? '—'}</td>
                <td className="px-4 py-3 text-center">
                  {rating ? (
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${rating.bg} ${rating.color}`}>
                      {rating.label}
                    </span>
                  ) : <span className="text-gray-400 text-xs">—</span>}
                </td>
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
          <span className="text-xs text-gray-500 font-medium">Overall (total &divide; 7)</span>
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
  employeeId,
}: {
  evaluations: Evaluation[]
  evaluators:  Evaluator[]
  employeeId?: string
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
                const is180       = ev.period === 180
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
                      is90  ? <ScoreTable90    scores={ev.scores} /> :
                      is180 ? <ScoreTable180   scores={ev.scores} /> :
                              <ScoreTable30_60 scores={ev.scores} period={ev.period} />
                    ) : (
                      <p className="px-6 py-4 text-sm text-gray-400 text-center">No score data.</p>
                    )}

                    {/* ── 180-day: Written Test, Guardrail, Growth and Support ── */}
                    {is180 && ev.writtenTest && (
                      <div className="border-t border-gray-100 px-5 py-3 bg-teal-50/50 flex items-center justify-between">
                        <span className="text-xs font-semibold text-teal-700">
                          Written Test Score: {ev.writtenTest.score}{ev.writtenTest.maxScore ? ` / ${ev.writtenTest.maxScore}` : ''}
                          {ev.writtenTest.maxScore ? ` (${((ev.writtenTest.score / ev.writtenTest.maxScore) * 100).toFixed(2)}%)` : ''}
                        </span>
                        {employeeId && (
                          <a
                            href={`/api/written-test/${employeeId}/${ev.writtenTest.filePath.replace(/\\/g, '/').split('/').pop()}`}
                            target="_blank" rel="noreferrer"
                            className="text-xs font-semibold text-teal-700 underline"
                          >
                            View File
                          </a>
                        )}
                      </div>
                    )}

                    {is180 && ev.guardrail180 && (
                      <div className="border-t border-gray-100 px-5 py-4">
                        <p className="text-xs font-semibold text-gray-500 mb-2">Guardrail Check</p>
                        <div className="space-y-2">
                          {GUARDRAIL_180_FIELDS.map(({ key, label }) => {
                            const item = ev.guardrail180?.[key]
                            if (!item) return null
                            const isCross = item.status === 'cross'
                            return (
                              <div key={key} className="flex items-start gap-2">
                                <span className={`text-xs font-bold px-1.5 py-0.5 rounded shrink-0 ${
                                  isCross ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                                }`}>
                                  {isCross ? '✗' : '✓'}
                                </span>
                                <div>
                                  <span className="text-xs font-medium text-gray-700">{label}</span>
                                  {isCross && item.justification && (
                                    <p className="text-xs text-gray-500 italic mt-0.5">&ldquo;{item.justification}&rdquo;</p>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}

                    {is180 && ev.developmentNotes180 && (
                      <div className="border-t border-gray-100 px-5 py-4 space-y-2">
                        <p className="text-xs font-semibold text-gray-500">Growth and Support</p>
                        {([
                          ['keyStrengths', 'Key strengths'],
                          ['developmentAreas', 'Development areas'],
                          ['supportTraining', 'Support / training'],
                        ] as const).map(([key, label]) => (
                          ev.developmentNotes180?.[key] ? (
                            <p key={key} className="text-xs text-gray-600">
                              <span className="font-semibold text-gray-700">{label}: </span>
                              {ev.developmentNotes180[key]}
                            </p>
                          ) : null
                        ))}
                      </div>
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
              {entry.additionalResponses?.recommendation && (
                <div className="mb-1">
                  <span className="inline-block text-xs font-semibold bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">
                    Recommendation: {RECOMMENDATION_180_LABELS[entry.additionalResponses.recommendation] ?? entry.additionalResponses.recommendation}
                  </span>
                  {entry.additionalResponses.extensionReason && (
                    <p className="text-xs text-gray-500 italic mt-1">
                      Reason for extension: &ldquo;{entry.additionalResponses.extensionReason}&rdquo;
                    </p>
                  )}
                </div>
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

      {/* ── Employee Feedback (30/60/90-day: free text) ── */}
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

      {/* ── Employee Feedback on Evaluator (180-day only) ── */}
      {ev.employeeFeedback180 && (
        <div className="border-t border-orange-100 pt-3">
          <p className="text-xs font-semibold text-blue-700 mb-2">
            Employee Feedback on Evaluator
            {ev.employeeFeedbackSubmittedAt && (
              <span className="ml-2 font-normal text-gray-400">
                · {formatDate(ev.employeeFeedbackSubmittedAt)}
              </span>
            )}
          </p>
          <div className="space-y-1.5">
            {EMPLOYEE_FEEDBACK_180_QUESTIONS.map(q => (
              <div key={q.key} className="flex items-start justify-between gap-3 text-sm">
                <span className="text-gray-600">{q.question}</span>
                <span className="shrink-0 font-semibold text-blue-700 whitespace-nowrap">
                  {employeeFeedback180ScaleLabel((ev.employeeFeedback180 as any)[q.key])}
                </span>
              </div>
            ))}
          </div>
          {ev.employeeFeedback180.supportSuggestion && (
            <p className="text-sm text-gray-700 leading-relaxed mt-2">
              <span className="font-semibold text-gray-500">One thing to support better: </span>
              {ev.employeeFeedback180.supportSuggestion}
            </p>
          )}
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