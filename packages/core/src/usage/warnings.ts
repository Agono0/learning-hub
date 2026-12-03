/**
 * Limit approaching warnings (LMT-001 and LMT-002, spec 15.24).
 *
 * A warning at stated shares of a limit, read from the same count the limit enforces,
 * fired once per cycle, and shown as a banner rather than a wall.
 *
 * The rules this module holds:
 *
 * - The thresholds are stated shares per limit and each fires at most once per
 *   billing cycle (rule 1), and the warning reads the same usage count the limit
 *   enforces (rule 2).
 * - An unlimited limit never warns, and crossing two thresholds at once fires only
 *   the higher one (rule 3).
 * - Dropping back below a threshold resets it for the cycle (rule 4).
 * - The warning names the limit, the count, the limit and the share in one sentence
 *   and links the usage screen and the plan screen (rule 5), and it fires from the
 *   metering path (rule 6).
 * - The banner offers exactly two actions and never blocks (LMT-002 rules 1 and 2).
 */

export const WARNING_THRESHOLDS = [0.8, 0.95] as const

export interface LimitReading {
  limitKey: string
  count: number
  limit: number | null
}

export interface LimitWarning {
  limitKey: string
  threshold: number
  line: string
  actions: { label: string; target: string }[]
}

/** LMT-001 rules 1 to 6: which warnings fire now, and none of them twice. */
export function limitWarnings(input: {
  reading: LimitReading
  periodId: string
  alreadyFired: readonly { periodId: string; limitKey: string; threshold: number }[]
}): LimitWarning[] {
  const { limit, count, limitKey } = input.reading
  if (limit === null) return []
  const share = limit > 0 ? count / limit : 0
  const crossed = WARNING_THRESHOLDS.filter((t) => share >= t)
  if (crossed.length === 0) return []
  const highest = crossed[crossed.length - 1]
  if (highest === undefined) return []
  const fired = new Set(
    input.alreadyFired
      .filter((f) => f.periodId === input.periodId && f.limitKey === limitKey)
      .map((f) => f.threshold),
  )
  if (fired.has(highest)) return []
  return [
    {
      limitKey,
      threshold: highest,
      line: `${limitKey} is at ${count} of ${limit}, which is ${Math.round(share * 100)}% of the limit.`,
      actions: [
        { label: 'manage the usage', target: '/settings/usage' },
        { label: 'see the plans', target: '/settings/plan' },
      ],
    },
  ]
}

/** LMT-001 rule 4: a threshold resets for the cycle when usage drops back below it. */
export function resetThresholds(input: {
  reading: LimitReading
  periodId: string
  fired: readonly { periodId: string; limitKey: string; threshold: number }[]
}): { periodId: string; limitKey: string; threshold: number }[] {
  const { limit, count, limitKey } = input.reading
  const share = limit && limit > 0 ? count / limit : 0
  return input.fired.filter((f) => {
    if (f.periodId !== input.periodId || f.limitKey !== limitKey) return true
    return share >= f.threshold
  })
}

/** LMT-002 rules 1 and 2: a banner with two actions, and nothing for a member who cannot act. */
export function warningBanner(input: { warning: LimitWarning; viewerCanAct: boolean }): {
  visible: boolean
  line: string
  actions: { label: string; target: string }[]
  blocks: false
} {
  if (!input.viewerCanAct) {
    return { visible: false, line: '', actions: [], blocks: false }
  }
  return {
    visible: true,
    line: input.warning.line,
    actions: input.warning.actions,
    blocks: false,
  }
}
