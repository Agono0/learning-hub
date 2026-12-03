/**
 * Learning insights — pure correlation math joining the body metrics the user
 * already logs (sleep, exercise, mood) with the learning metrics the app
 * already records (retention, review volume, focus minutes).
 *
 * Honesty rules (same spirit as physiology.ts): small samples are labelled,
 * correlation never implies causation, and every statement is generated from
 * the numbers — never embellished.
 */

import { createTranslator } from './i18n/index'

export interface DailyMetric {
  date: string // YYYY-MM-DD
  value: number | null
}

export interface InsightInput {
  sleep: DailyMetric[] // hours
  sleepQuality: DailyMetric[] // 1..5
  exercise: DailyMetric[] // minutes
  mood: DailyMetric[] // 1..5
  focusMinutes: DailyMetric[]
  reviews: DailyMetric[]
  /** true retention 0..1 (mature reviews only), null when the day has too few mature reviews */
  retention: DailyMetric[]
}

export interface Insight {
  id: string
  label: string
  /** Pearson r, or null when it cannot be computed (no variance / tiny n) */
  r: number | null
  n: number
  direction: 'positive' | 'negative' | 'none'
  statement: string
  caveat: string
  /**
   * true when the pair count is at least MIN_RELIABLE_N and r could be
   * computed. Surfaces use it to decide which insights to promote.
   */
  reliable: boolean
  /**
   * Two-sided p for r, from the Fisher z approximation (`fisherPValue`).
   * null when r is null. A p value is not proof of anything — it only says how
   * easily n days of noise could produce this r, which is exactly what the
   * strength word on its own cannot say.
   */
  pValue: number | null
  /**
   * Sample-size-aware confidence, so a strong r at n=12 is not shown with the
   * same weight as a strong r at n=55. Wording of `statement` is unchanged:
   * this is a separate field for surfaces to use.
   */
  confidence: 'low' | 'moderate' | 'high'
  /** Rank (Spearman) correlation of the same pairs: steadier when one day is extreme. */
  rankR: number | null
  /** true when dropping any single day moves |r| by more than OUTLIER_R_SHIFT. */
  outlierSensitive: boolean
  /** Days the pair was shifted by before matching: 0 for same-day, 1 for "night before". */
  lagDays: number
}

/**
 * Product heuristic, not a statistical threshold: below this many paired days
 * an insight is labelled a hint and is not promoted. No power calculation
 * stands behind the number of 10.
 */
export const MIN_RELIABLE_N = 10

export interface InsightsReport {
  insights: Insight[]
  /** days with enough joined data — surfaced so the UI can be honest */
  daysWithRetention: number
  /**
   * true when the report also carries the one-day-shifted night-before pair. The surfaces use it to
   * decide whether to render the exception sentence; the sentence itself is a catalog key, because
   * an Arabic screen must not be handed English as data (spec 38.06).
   */
  includesNightBeforePair: boolean
  /** How many pairs were tested in this one report (a chance finding gets likelier with each). */
  comparisonsTested: number
  /**
   * The fixed pairing sentence in English, kept for callers that read the report as data.
   * @deprecated surfaces render the catalog key `insights.method.pairing`; this stays populated so
   * no consumer loses the sentence it used to read.
   */
  pairingNote: string
  /**
   * The fixed method sentence in English, kept for the same reason.
   * @deprecated surfaces render the catalog key `insights.method.note`.
   */
  methodNote: string
}

export interface InsightsOptions {
  /**
   * Add the one-day-shifted pair `sleep-retention-next-day`: sleep logged for a
   * night against the NEXT day's retention. Off by default so the six existing
   * ids and their numbers stay exactly as they were.
   */
  includeNextDaySleep?: boolean
}

/** Fixed sentence: same-day pairing, stated on every surface. Kept: nothing is deleted, the
 * catalog key is the surface's source and this is the data form. */
export const SAME_DAY_PAIRING_NOTE =
  "Each pair uses the same local day: sleep, exercise and mood logged for a day are matched with that day's reviews, never the next day's."

/** Fixed sentence about the extra checks and their limits. Kept for the same reason. */
export const METHOD_NOTE =
  'Every pair is checked three ways: Pearson r, a rank correlation that ignores how extreme a day is, and a p value that accounts for how many days you have. All pairs are tested at once, so one of them can look notable by chance.'

/** How far a single dropped day has to move |r| before a pair is called outlier-sensitive. */
export const OUTLIER_R_SHIFT = 0.15

/**
 * Pearson correlation of the paired (non-null) samples.
 * Returns null when fewer than MIN_N pairs or zero variance on either side.
 */
export function pearson(
  a: Array<number | null>,
  b: Array<number | null>,
): { r: number | null; n: number } {
  const MIN_N = 3
  const pairs: Array<[number, number]> = []
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const x = a[i]
    const y = b[i]
    if (x != null && y != null) pairs.push([x, y])
  }
  const n = pairs.length
  if (n < MIN_N) return { r: null, n }

  let sx = 0
  let sy = 0
  for (const [x, y] of pairs) {
    sx += x
    sy += y
  }
  const mx = sx / n
  const my = sy / n

  let cov = 0
  let vx = 0
  let vy = 0
  for (const [x, y] of pairs) {
    const dx = x - mx
    const dy = y - my
    cov += dx * dy
    vx += dx * dx
    vy += dy * dy
  }
  if (vx === 0 || vy === 0) return { r: null, n }
  const r = cov / Math.sqrt(vx * vy)
  return { r: Math.max(-1, Math.min(1, r)), n }
}

export function strengthOf(r: number): 'strong' | 'notable' | 'weak' {
  const a = Math.abs(r)
  if (a >= 0.5) return 'strong'
  if (a >= 0.3) return 'notable'
  return 'weak'
}

/**
 * Direction of a link (LSI-203). Values inside the 0.05 dead zone, either side
 * of zero, read as no link. The cut is strict, so exactly 0.05 is `none`.
 */
export function directionOf(r: number): 'positive' | 'negative' | 'none' {
  return r > 0.05 ? 'positive' : r < -0.05 ? 'negative' : 'none'
}

/**
 * Pairs each primary day with the secondary value on the same date, or on the
 * date `lagDays` later when a lag is asked for. A lag pairs a behaviour with
 * what followed it; the six same-day pairs never pass a lag.
 */
export function alignByDate(
  primary: DailyMetric[],
  secondary: DailyMetric[],
  lagDays = 0,
): Array<[number | null, number | null]> {
  const byDate = new Map(secondary.map((d) => [d.date, d.value]))
  return primary.map((d) => [
    d.value,
    byDate.get(lagDays === 0 ? d.date : addDays(d.date, lagDays)) ?? null,
  ])
}

/** YYYY-MM-DD plus a whole number of days, on the calendar, not on a timestamp. */
function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const shifted = new Date(Date.UTC(y!, m! - 1, d!))
  shifted.setUTCDate(shifted.getUTCDate() + days)
  return shifted.toISOString().slice(0, 10)
}

/** Average ranks with ties sharing their mean rank — the input to a rank correlation. */
function ranks(values: number[]): number[] {
  const order = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v)
  const out = new Array<number>(values.length)
  let i = 0
  while (i < order.length) {
    let j = i
    while (j + 1 < order.length && order[j + 1]!.v === order[i]!.v) j++
    const meanRank = (i + j) / 2 + 1
    for (let k = i; k <= j; k++) out[order[k]!.i] = meanRank
    i = j + 1
  }
  return out
}

/**
 * Spearman rank correlation: Pearson r on ranks. One 14-hour sleep entry can
 * move a plain r a long way; its rank barely moves. Returns null on the same
 * terms as `pearson`.
 */
export function spearman(
  a: Array<number | null>,
  b: Array<number | null>,
): { r: number | null; n: number } {
  const pairs: Array<[number, number]> = []
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const x = a[i]
    const y = b[i]
    if (x != null && y != null) pairs.push([x, y])
  }
  if (pairs.length < 3) return { r: null, n: pairs.length }
  const { r } = pearson(ranks(pairs.map(([x]) => x)), ranks(pairs.map(([, y]) => y)))
  return { r, n: pairs.length }
}

/** Standard normal CDF, from the Abramowitz and Stegun 7.1.26 erf approximation. */
function normalCdf(z: number): number {
  const sign = z < 0 ? -1 : 1
  // The series is erf(z / sqrt 2); the approximation below is for erf itself.
  const x = Math.abs(z) / Math.SQRT2
  const t = 1 / (1 + 0.3275911 * x)
  const erf =
    sign *
    (1 -
      ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
        t *
        Math.exp(-x * x))
  return 0.5 * (1 + erf)
}

/**
 * Two-sided p for a correlation of n days, using the Fisher z transform with
 * its usual standard error of 1/sqrt(n-3). It is an approximation, and it is
 * reported as a number with the caveat beside it, never as a verdict.
 */
export function fisherPValue(r: number, n: number): number | null {
  if (n < 4) return null
  const clamped = Math.max(-0.999999, Math.min(0.999999, r))
  const z = 0.5 * Math.log((1 + clamped) / (1 - clamped)) * Math.sqrt(n - 3)
  const p = 2 * (1 - normalCdf(Math.abs(z)))
  return Math.max(0, Math.min(1, p))
}

/** true when dropping any single day moves |r| by more than OUTLIER_R_SHIFT. */
export function outlierSensitive(a: number[], b: number[]): boolean {
  if (a.length < 4 || a.length !== b.length) return false
  const full = pearson(a, b).r
  if (full == null) return false
  for (let drop = 0; drop < a.length; drop++) {
    const { r } = pearson(
      a.filter((_, i) => i !== drop),
      b.filter((_, i) => i !== drop),
    )
    if (r != null && Math.abs(r - full) > OUTLIER_R_SHIFT) return true
  }
  return false
}

/** Sample-size-aware confidence. Wording of `statement` is untouched. */
export function confidenceOf(r: number | null, n: number): 'low' | 'moderate' | 'high' {
  if (r == null) return 'low'
  const p = fisherPValue(r, n)
  if (n >= MIN_RELIABLE_N && p != null && p < 0.05) return 'high'
  if (n >= MIN_RELIABLE_N) return 'moderate'
  return 'low'
}

/**
 * Computes the cross-metric insight list. Every insight pairs one behaviour
 * metric with one learning outcome (retention first, review volume second).
 */
export function computeLearningInsights(
  input: InsightInput,
  options: InsightsOptions = {},
): InsightsReport {
  const defs: Array<{
    id: string
    label: string
    metric: DailyMetric[]
    against: DailyMetric[]
    unit: string
    againstLabel: string
    /** Days to shift the outcome side by before matching. 0 is same-day. */
    lagDays?: number
  }> = [
    {
      id: 'sleep-retention',
      label: 'Sleep duration',
      metric: input.sleep,
      against: input.retention,
      unit: 'h',
      againstLabel: 'retention',
    },
    {
      id: 'sleep-quality-retention',
      label: 'Sleep quality',
      metric: input.sleepQuality,
      against: input.retention,
      unit: '/5',
      againstLabel: 'retention',
    },
    {
      id: 'exercise-retention',
      label: 'Exercise',
      metric: input.exercise,
      against: input.retention,
      unit: ' min',
      againstLabel: 'retention',
    },
    {
      id: 'mood-retention',
      label: 'Mood',
      metric: input.mood,
      against: input.retention,
      unit: '/5',
      againstLabel: 'retention',
    },
    {
      id: 'focus-reviews',
      label: 'Focus minutes',
      metric: input.focusMinutes,
      against: input.reviews,
      unit: ' min',
      againstLabel: 'reviews done',
    },
    {
      id: 'sleep-focus',
      label: 'Sleep duration',
      metric: input.sleep,
      against: input.focusMinutes,
      unit: 'h',
      againstLabel: 'focus minutes',
    },
  ]

  if (options.includeNextDaySleep) {
    defs.push({
      id: 'sleep-retention-next-day',
      label: 'Sleep duration the night before',
      metric: input.sleep,
      against: input.retention,
      unit: 'h',
      againstLabel: "next day's retention",
      lagDays: 1,
    })
  }

  const insights: Insight[] = []
  const daysWithRetention = input.retention.filter((d) => d.value != null).length

  for (const def of defs) {
    const lagDays = def.lagDays ?? 0
    const pairs = alignByDate(def.metric, def.against, lagDays)
    const xs = pairs.map(([a]) => a)
    const ys = pairs.map(([, b]) => b)
    const { r, n } = pearson(xs, ys)
    const rank = spearman(xs, ys)
    const pairedXs = xs.filter((x): x is number => x != null)
    const pairedYs = ys.filter((y): y is number => y != null)
    let direction: Insight['direction'] = 'none'
    let statement: string
    if (r == null) {
      statement =
        n < 3
          ? `Not enough days with both ${def.label.toLowerCase()} and ${def.againstLabel} logged yet (n=${n}).`
          : `No measurable relationship between ${def.label.toLowerCase()} and ${def.againstLabel} in your data so far.`
    } else {
      direction = directionOf(r)
      statement =
        direction === 'none'
          ? `No measurable relationship between ${def.label.toLowerCase()} and ${def.againstLabel} in your data so far.`
          : `${strengthOf(r)} ${direction} link: days with more ${def.label.toLowerCase()} tend to come with ${
              direction === 'positive' ? 'higher' : 'lower'
            } ${def.againstLabel} (r=${r.toFixed(2)}, n=${n}).`
    }

    const caveat =
      n < MIN_RELIABLE_N
        ? `Only ${n} day${n === 1 ? '' : 's'} with both numbers — treat as a hint, not a finding.`
        : r == null || direction === 'none'
          ? `No relationship to interpret at n=${n}.`
          : 'Correlation is not causation — but with n=' + n + ' it is worth noticing.'
    const reliable = r != null && n >= MIN_RELIABLE_N

    insights.push({
      id: def.id,
      label: def.label,
      r,
      n,
      direction,
      statement,
      caveat,
      reliable,
      pValue: r == null ? null : fisherPValue(r, n),
      confidence: confidenceOf(r, n),
      rankR: rank.r,
      outlierSensitive:
        pairedXs.length === n && pairedYs.length === n && outlierSensitive(pairedXs, pairedYs),
      lagDays,
    })
  }

  return {
    insights,
    daysWithRetention,
    includesNightBeforePair: options.includeNextDaySleep === true,
    comparisonsTested: insights.length,
    pairingNote:
      options.includeNextDaySleep === true
        ? `${SAME_DAY_PAIRING_NOTE} The one exception is the night-before pair, which is labelled as such.`
        : SAME_DAY_PAIRING_NOTE,
    methodNote: METHOD_NOTE,
  }
}

/** Two decimals, or an em-free dash when the number could not be computed. */
function fixed(value: number | null, digits: number): string {
  return value == null ? '-' : value.toFixed(digits)
}

/** The numbers behind one insight, on one line, so a reader can check the sentence. */
function insightNumbersLine(insight: Insight): string {
  const parts = [
    `n=${insight.n}`,
    `r=${fixed(insight.r, 2)}`,
    `p=${fixed(insight.pValue, 3)}`,
    `rank r=${fixed(insight.rankR, 2)}`,
    `confidence=${insight.confidence}`,
  ]
  if (insight.lagDays === 1) parts.push('night before')
  if (insight.outlierSensitive) parts.push('one day moves it')
  if (!insight.reliable) parts.push('hint: too few days to rely on')
  return parts.join(' · ')
}

/**
 * A terminal rendering of one insights run (spec 38.08 LSI-805): the pairing
 * sentence first, then each pair with the app's own statement and caveat and
 * the numbers behind them, then how many pairs were tested at once and the
 * method note. Pure and host-free, so the CLI prints exactly what the app
 * computes and a test can read it without capturing stdout.
 */
export function insightReportLines(report: InsightsReport, locale = 'en'): string[] {
  const { t } = createTranslator(locale)
  const lines = [
    `How days are paired: ${t('insights.method.pairing')}`,
    ...(report.includesNightBeforePair ? [`  ${t('insights.method.pairing.nightBefore')}`] : []),
    `Days with both sides logged: ${report.daysWithRetention}`,
  ]
  for (const insight of report.insights) {
    lines.push('', insight.label, `  ${insight.statement}`, `  ${insight.caveat}`)
    lines.push(`  ${insightNumbersLine(insight)}`)
  }
  lines.push(
    '',
    `Pairs tested in this report: ${report.comparisonsTested}`,
    t('insights.method.checks'),
  )
  return lines
}
