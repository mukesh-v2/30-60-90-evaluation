export const SCORE_MAP_30_60: Record<string, number> = {
  below_average:       1,
  needs_improvement:   2,
  meets_expectation:   3,
  exceeds_expectation: 4,
}

export const SCORE_MAP_90: Record<string, number> = {
  BA: 1,
  BE: 2,
  ME: 3,
  EE: 4,
}

// 180-day ratings use the same word-based scale as 30/60-day
export function getScore(period: number, rating: string): number | null {
  const map = period === 90 ? SCORE_MAP_90 : SCORE_MAP_30_60
  return map[rating] ?? null
}

export function computeAverage(period: number, scores: { rating: string }[]): number | null {
  const values = scores
    .map(s => getScore(period, s.rating))
    .filter((v): v is number => v !== null)
  if (values.length === 0) return null
  return values.reduce((a, b) => a + b, 0) / values.length
}

export function averageLabel(avg: number): { label: string; color: string; bg: string } {
  if (avg >= 3.5) return { label: 'Exceeds Expectation', color: 'text-green-700',  bg: 'bg-green-100'  }
  if (avg >= 2.5) return { label: 'Meets Expectation',   color: 'text-blue-700',   bg: 'bg-blue-100'   }
  if (avg >= 1.5) return { label: 'Needs Improvement',   color: 'text-orange-700', bg: 'bg-orange-100' }
  return              { label: 'Below Average',          color: 'text-red-700',    bg: 'bg-red-100'    }
}

// 180-day (6-month) final score band — distinct thresholds from the 30/60/90-day bands above
export function averageLabel180(avg: number): { label: string; color: string; bg: string } {
  if (avg >= 3.5) return { label: 'Exceeds Expectation', color: 'text-green-700',  bg: 'bg-green-100'  }
  if (avg >= 3.0) return { label: 'Meets Expectation',   color: 'text-blue-700',   bg: 'bg-blue-100'   }
  if (avg >= 2.0) return { label: 'Needs Improvement',   color: 'text-orange-700', bg: 'bg-orange-100' }
  return              { label: 'Below Expectation',      color: 'text-red-700',    bg: 'bg-red-100'    }
}