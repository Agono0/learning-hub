/**
 * Learning HUB: recurrence exceptions in a calendar round trip and blocks
 * across time zones (PLN-175, PLN-176). Exceptions attach to their series by
 * identifier. A zone change is never an exception.
 */

export const MAX_EXCEPTIONS_PER_SERIES = 200

export interface Series {
  id: string
  start: number
  /** Null for an open-ended series. */
  end: number | null
}

export type ExceptionKind = 'edited' | 'cancelled'

export interface SeriesException {
  seriesId: string
  /** The original occurrence instant this exception replaces. */
  occurrence: number
  kind: ExceptionKind
}

export interface ImportPreview {
  attached: SeriesException[]
  /** Exceptions whose series is missing. They become single blocks and the preview says so. */
  asSingleBlocks: SeriesException[]
  /** Outside the series span, dropped with a count. */
  dropped: number
  /** Series that need a split because they hold too many exceptions. */
  needsSplit: string[]
}

export function previewImport(
  series: readonly Series[],
  exceptions: readonly SeriesException[],
): ImportPreview {
  const byId = new Map(series.map((s) => [s.id, s]))
  const attached: SeriesException[] = []
  const asSingleBlocks: SeriesException[] = []
  let dropped = 0
  for (const e of exceptions) {
    const s = byId.get(e.seriesId)
    if (!s) {
      asSingleBlocks.push(e)
      continue
    }
    if (e.occurrence < s.start || (s.end !== null && e.occurrence > s.end)) {
      dropped += 1
      continue
    }
    attached.push(e)
  }
  const counts = new Map<string, number>()
  for (const e of attached) counts.set(e.seriesId, (counts.get(e.seriesId) ?? 0) + 1)
  const needsSplit = [...counts].filter(([, n]) => n > MAX_EXCEPTIONS_PER_SERIES).map(([id]) => id)
  return { attached, asSingleBlocks, dropped, needsSplit }
}

/** An edited occurrence exports as an exception of its series, a skipped one as a cancelled occurrence. */
export function exportKind(occurrenceState: 'edited' | 'skipped'): ExceptionKind {
  return occurrenceState === 'edited' ? 'edited' : 'cancelled'
}

function key(e: SeriesException): string {
  return `${e.seriesId}|${e.occurrence}|${e.kind}`
}

/** Compares exception sets for the round-trip tests, ignoring order. */
export function sameExceptionSet(
  a: readonly SeriesException[],
  b: readonly SeriesException[],
): boolean {
  if (a.length !== b.length) return false
  const sb = new Set(b.map(key))
  return a.every((e) => sb.has(key(e)))
}

export type RuleEditChoice = 'keep' | 'drop' | 'reset'

/** What each choice does when the series rule is edited afterwards. */
export function applyRuleEdit(
  exceptions: readonly SeriesException[],
  choice: RuleEditChoice,
): SeriesException[] {
  if (choice === 'keep') return [...exceptions]
  return []
}

export const RULE_EDIT_EXPLANATIONS: Record<RuleEditChoice, string> = {
  keep: 'keeps every edited and cancelled occurrence where it is',
  drop: 'removes the exceptions and leaves the new rule to place every occurrence',
  reset: 'removes the exceptions and restores edited occurrences to their rule times',
}

export type BlockKind = 'wall-clock' | 'fixed'

export interface PlanBlock {
  id: string
  kind: BlockKind
  /** Absolute start. */
  at: number
  /** Local hour of day in the zone the block was made in, for wall-clock blocks. */
  localMinutes: number
  madeInZone: string
  /** Study hours as minutes after midnight, used to flag a landing outside waking hours. */
  running?: boolean
}

export interface ZoneShift {
  blocks: PlanBlock[]
  flaggedOutsideWaking: string[]
  announcement: { fixedItemId: string; oldLocalMinutes: number; newLocalMinutes: number } | null
}

function localMinutesIn(ms: number, offsetMin: number): number {
  return (((Math.floor(ms / 60_000) + offsetMin) % 1440) + 1440) % 1440
}

/**
 * On a zone change wall-clock blocks keep their local hour and shift their
 * absolute time. Fixed items keep their absolute time and show a new local
 * hour. Past blocks and the running block are untouched. A block that lands
 * outside waking hours is flagged, not moved. The announcement names the next
 * fixed item's old and new local hour, once.
 */
export function shiftZone(input: {
  blocks: readonly PlanBlock[]
  oldOffsetMin: number
  newOffsetMin: number
  nowMs: number
  waking: { startMin: number; endMin: number }
}): ZoneShift {
  const delta = input.oldOffsetMin - input.newOffsetMin
  const flagged: string[] = []
  const blocks = input.blocks.map((b): PlanBlock => {
    if (b.at <= input.nowMs || b.running || b.kind === 'fixed') return b
    const at = b.at + delta * 60_000
    // The local hour is kept, so it is checked against the waking hours in force after the shift.
    const local = b.localMinutes
    if (local < input.waking.startMin || local >= input.waking.endMin) flagged.push(b.id)
    return { ...b, at }
  })
  const nextFixed = input.blocks
    .filter((b) => b.kind === 'fixed' && b.at > input.nowMs)
    .sort((a, b) => a.at - b.at)[0]
  return {
    blocks,
    flaggedOutsideWaking: flagged,
    announcement: nextFixed
      ? {
          fixedItemId: nextFixed.id,
          oldLocalMinutes: localMinutesIn(nextFixed.at, input.oldOffsetMin),
          newLocalMinutes: localMinutesIn(nextFixed.at, input.newOffsetMin),
        }
      : null,
  }
}

/** A zone change is not an exception and never creates one. */
export function zoneChangeCreatesException(): false {
  return false
}

/** The device zone is read at session start. A change during a session does not move the running block. */
export function zoneForSession(zoneAtStart: string, _zoneNow: string): string {
  return zoneAtStart
}

/** The server stores absolute times and the zone used when the block was made. It never recalculates from the device zone. */
export function storedBlock(b: PlanBlock): { at: number; zone: string } {
  return { at: b.at, zone: b.madeInZone }
}
