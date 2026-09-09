import { getScore, computeAverage, averageLabel, averageLabel180 } from '@/lib/utils/scoreUtils'
import { PERIOD_180_PARAMS } from '@/lib/utils/period180Params'

export interface ParameterScore {
  parameter: string
  rating:    string
  remark:    string
}

export const RATING_30_60: Record<string, { label: string; color: string; bg: string }> = {
  below_average:       { label: 'Below Average',       color: 'text-red-700',    bg: 'bg-red-100'    },
  needs_improvement:   { label: 'Needs Improvement',   color: 'text-orange-700', bg: 'bg-orange-100' },
  meets_expectation:   { label: 'Meets Expectation',   color: 'text-blue-700',   bg: 'bg-blue-100'   },
  exceeds_expectation: { label: 'Exceeds Expectation', color: 'text-green-700',  bg: 'bg-green-100'  },
}

export const RATING_90: Record<string, { label: string; color: string; bg: string }> = {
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

export function ScoreTable30_60({ scores, period }: { scores: ParameterScore[]; period: number }) {
  const avg     = computeAverage(period, scores)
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

export function ScoreTable180({ scores }: { scores: ParameterScore[] }) {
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

export function ScoreTable90({ scores }: { scores: ParameterScore[] }) {
  const avg     = computeAverage(90, scores)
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