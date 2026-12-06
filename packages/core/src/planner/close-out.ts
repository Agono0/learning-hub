/**
 * Study day close-out (spec 19.4, PLN-134). Pure rules for when the close-out shows, which numbers it
 * lists, and which optional question it asks. The page owns storage and passes the records in.
 *
 * What the close-out is not: it never scores the day, never changes a review date and never edits the plan
 * by itself (rules 2, 6, 7). Skipping writes only the skip (rule 5).
 */

/** The study day boundary from the calendar settings: the hour a new study day starts (0 to 23, default 4 in the UI). */
export function studyDayKey(now: Date, zoneOffsetMinutes: number, dayStartHour: number): string {
  // Shift the instant back by the boundary hour, then read the calendar day in the learner's zone.
  const shifted = now.getTime() - dayStartHour * 3_600_000 - zoneOffsetMinutes * 60_000
  return new Date(shifted).toISOString().slice(0, 10)
}

/** What was recorded for one study day while it was running. */
export interface DaySnapshot {
  dayKey: string
  plannedMinutes: number
  doneMinutes: number
  reviewsDone: number
}

/** What the learner did with a day's close-out. Only the time of a skip is kept for a skip (rule 5). */
export interface CloseOutRecord {
  dayKey: string
  status: 'closed' | 'skipped'
  /** Prompt the learner was shown, so the next one differs. */
  promptId: string
  answer?: string
  /** ISO time of the close or the skip. */
  at: string
}

/** Five short prompts, written as full translated sentences in the catalog (no fragments). */
export const CLOSE_OUT_PROMPTS = [
  'went-well',
  'got-in-the-way',
  'tomorrow-first',
  'felt-today',
  'one-thing-learned',
] as const
export type CloseOutPromptId = (typeof CLOSE_OUT_PROMPTS)[number]

/** Longest answer kept, so a paste cannot fill local storage. */
export const MAX_ANSWER_LENGTH = 500

/** The next prompt: the one after the last shown, so the same prompt never repeats back to back (rule 5). */
export function nextPrompt(records: readonly CloseOutRecord[]): CloseOutPromptId {
  const last = [...records].sort((a, b) => (a.at < b.at ? 1 : -1))[0]?.promptId
  const i = CLOSE_OUT_PROMPTS.findIndex((p) => p === last)
  return CLOSE_OUT_PROMPTS[(i + 1) % CLOSE_OUT_PROMPTS.length]!
}

/** Keep a snapshot only when the day had a block or a review (rule 1: nothing to close otherwise). */
export function hasActivity(s: DaySnapshot): boolean {
  return s.plannedMinutes > 0 || s.reviewsDone > 0
}

/** Update today's snapshot from fresh numbers. Numbers never go down within a day (a late read must not erase work). */
export function mergeDaySnapshot(prev: DaySnapshot | undefined, next: DaySnapshot): DaySnapshot {
  if (!prev || prev.dayKey !== next.dayKey) return { ...next }
  return {
    dayKey: next.dayKey,
    plannedMinutes: Math.max(prev.plannedMinutes, next.plannedMinutes),
    doneMinutes: Math.max(prev.doneMinutes, next.doneMinutes),
    reviewsDone: Math.max(prev.reviewsDone, next.reviewsDone),
  }
}

/**
 * The close-out to show right now, or null. It shows for the newest finished study day that had activity and
 * has no record yet, and only once the boundary has passed (the day is strictly before the current study day).
 */
export function pendingCloseOut(
  snapshots: readonly DaySnapshot[],
  records: readonly CloseOutRecord[],
  currentStudyDay: string,
): DaySnapshot | null {
  // The ledger can answer before it has rows; an empty answer means nothing is pending.
  const handled = new Set((records ?? []).map((r) => r.dayKey))
  const candidates = (snapshots ?? [])
    .filter((s) => s.dayKey < currentStudyDay && !handled.has(s.dayKey) && hasActivity(s))
    .sort((a, b) => (a.dayKey < b.dayKey ? 1 : -1))
  return candidates[0] ?? null
}

/** Minutes planned but not done. Never negative: finishing early does not create credit (PLN-130 rule 5). */
export function unfinishedMinutes(s: DaySnapshot): number {
  return Math.max(0, s.plannedMinutes - s.doneMinutes)
}

/** Record a close or a skip. A skip keeps no answer. Returns the same list when the day already has a record. */
export function recordCloseOut(
  records: readonly CloseOutRecord[],
  input: { dayKey: string; promptId: string; answer?: string; skipped: boolean; at: Date },
): CloseOutRecord[] {
  if (records.some((r) => r.dayKey === input.dayKey)) return [...records]
  const answer = input.skipped ? '' : (input.answer ?? '').trim().slice(0, MAX_ANSWER_LENGTH)
  const rec: CloseOutRecord = {
    dayKey: input.dayKey,
    status: input.skipped ? 'skipped' : 'closed',
    promptId: input.promptId,
    ...(answer ? { answer } : {}),
    at: input.at.toISOString(),
  }
  // Keep the last 60 records, newest first; older days are history, not state.
  return [rec, ...records].slice(0, 60)
}

/** Drop snapshots older than the newest 30 days, so storage stays small. */
export function pruneSnapshots(snapshots: readonly DaySnapshot[]): DaySnapshot[] {
  return [...snapshots].sort((a, b) => (a.dayKey < b.dayKey ? 1 : -1)).slice(0, 30)
}

/** Read stored JSON tolerantly. Bad rows are dropped. */
export function parseSnapshots(raw: unknown): DaySnapshot[] {
  if (!Array.isArray(raw)) return []
  const out: DaySnapshot[] = []
  for (const r of raw as Record<string, unknown>[]) {
    if (!r || typeof r !== 'object') continue
    const { dayKey, plannedMinutes, doneMinutes, reviewsDone } = r
    if (typeof dayKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) continue
    const ok = [plannedMinutes, doneMinutes, reviewsDone].every(
      (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0,
    )
    if (!ok) continue
    out.push({
      dayKey,
      plannedMinutes: plannedMinutes as number,
      doneMinutes: doneMinutes as number,
      reviewsDone: reviewsDone as number,
    })
  }
  return pruneSnapshots(out)
}

export function parseCloseOutRecords(raw: unknown): CloseOutRecord[] {
  if (!Array.isArray(raw)) return []
  const out: CloseOutRecord[] = []
  for (const r of raw as Record<string, unknown>[]) {
    if (!r || typeof r !== 'object') continue
    if (typeof r.dayKey !== 'string' || typeof r.promptId !== 'string' || typeof r.at !== 'string')
      continue
    if (r.status !== 'closed' && r.status !== 'skipped') continue
    out.push({
      dayKey: r.dayKey,
      status: r.status,
      promptId: r.promptId,
      ...(typeof r.answer === 'string' && r.answer
        ? { answer: r.answer.slice(0, MAX_ANSWER_LENGTH) }
        : {}),
      at: r.at,
    })
  }
  return out.slice(0, 60)
}
