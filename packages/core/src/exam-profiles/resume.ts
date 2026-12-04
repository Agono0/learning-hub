/**
 * The resume offer for sittings left open (spec 24/24 ARE-237). Pure: "now" is
 * passed in. The clock is the server's `endsAt`, so what a learner sees is the
 * time the sitting really has left, not a timer that kept or lost seconds on
 * a closed screen.
 */
export interface OpenSittingRow {
  id: number
  profileId: number
  startedAt: string
  /** Server end instant, ISO. */
  endsAt: string
}

export interface ResumeOffer {
  attemptId: number
  profileId: number
  startedAt: string
  /** Milliseconds left on the server clock; 0 once the end has passed. */
  remainingMs: number
  /** True once the end passed: opening it submits what was saved, it cannot be continued. */
  overdue: boolean
}

/** One offer per open sitting, ones with time left first, then newest start first. */
export function buildResumeOffers(rows: readonly OpenSittingRow[], nowMs: number): ResumeOffer[] {
  const offers: ResumeOffer[] = []
  for (const row of rows) {
    const end = Date.parse(row.endsAt)
    if (Number.isNaN(end)) continue
    const remainingMs = Math.max(0, end - nowMs)
    offers.push({
      attemptId: row.id,
      profileId: row.profileId,
      startedAt: row.startedAt,
      remainingMs,
      overdue: remainingMs === 0,
    })
  }
  return offers.sort(
    (a, b) =>
      Number(a.overdue) - Number(b.overdue) ||
      b.startedAt.localeCompare(a.startedAt) ||
      b.attemptId - a.attemptId,
  )
}

// ─── recovering a sitting whose tab died between saves (ARE-238) ────────────

/** One saved answer, as a draft on either side holds it. */
export interface DraftAnswer {
  cardId: number
  value: string | number | null
  /** When this copy was stored, epoch ms, on the clock of the side that stored it. */
  savedAtMs: number
  /** Times the answer was changed after its first save; absent counts as 0. */
  changes?: number
}

/** A question both sides answered differently, and which side the rule kept. */
export interface DraftConflict {
  cardId: number
  kept: 'server' | 'local'
  serverValue: DraftAnswer['value']
  localValue: DraftAnswer['value']
}

export interface MergedDrafts {
  answers: DraftAnswer[]
  conflicts: DraftConflict[]
  /** Answers only the local draft had: these are the ones the tab died before saving. */
  recoveredFromLocal: number
}

/**
 * The conflict rule on resume, stated once so the screen can say it:
 *
 * 1. An answer only one side has is kept.
 * 2. When both have the same value, the server's copy is kept.
 * 3. When they differ, the copy with more recorded edits wins, because an edit
 *    count only goes up. If the counts are equal, the later save wins, and if
 *    that is equal too, the server's copy wins. The server's clock is the one
 *    that decides when the sitting ends, so it is the tiebreak, not the device's.
 *
 * Pure. The result is sorted by card id and lists every conflict with the side
 * it kept, so nothing is overwritten without being shown.
 */
export function mergeResumeDrafts(
  server: readonly DraftAnswer[],
  local: readonly DraftAnswer[],
): MergedDrafts {
  const byCard = new Map<number, { server?: DraftAnswer; local?: DraftAnswer }>()
  for (const a of server) byCard.set(a.cardId, { ...byCard.get(a.cardId), server: a })
  for (const a of local) byCard.set(a.cardId, { ...byCard.get(a.cardId), local: a })
  const answers: DraftAnswer[] = []
  const conflicts: DraftConflict[] = []
  let recoveredFromLocal = 0
  for (const [cardId, pair] of [...byCard.entries()].sort((a, b) => a[0] - b[0])) {
    const { server: s, local: l } = pair
    if (s && !l) {
      answers.push(s)
    } else if (l && !s) {
      answers.push(l)
      recoveredFromLocal++
    } else if (s && l) {
      if (s.value === l.value) {
        answers.push(s)
        continue
      }
      const sEdits = s.changes ?? 0
      const lEdits = l.changes ?? 0
      const localWins = lEdits > sEdits || (lEdits === sEdits && l.savedAtMs > s.savedAtMs)
      answers.push(localWins ? l : s)
      if (localWins) recoveredFromLocal++
      conflicts.push({
        cardId,
        kept: localWins ? 'local' : 'server',
        serverValue: s.value,
        localValue: l.value,
      })
    }
  }
  return { answers, conflicts, recoveredFromLocal }
}

/** localStorage key for one sitting's local draft, so two sittings never share one. */
export function resumeDraftKey(attemptId: number): string {
  return `exam-sitting-draft:${attemptId}`
}

/**
 * Read a stored local draft. Anything that is not a list of well-formed answers
 * is treated as no draft: a corrupt entry must never block a resume.
 */
export function parseResumeDraft(raw: string | null): DraftAnswer[] {
  if (raw === null) return []
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(parsed)) return []
  const out: DraftAnswer[] = []
  for (const entry of parsed) {
    if (typeof entry !== 'object' || entry === null) continue
    const e = entry as Record<string, unknown>
    const value = e.value
    if (
      typeof e.cardId !== 'number' ||
      !Number.isInteger(e.cardId) ||
      typeof e.savedAtMs !== 'number' ||
      !(value === null || typeof value === 'string' || typeof value === 'number')
    ) {
      continue
    }
    out.push({
      cardId: e.cardId,
      value,
      savedAtMs: e.savedAtMs,
      ...(typeof e.changes === 'number' ? { changes: e.changes } : {}),
    })
  }
  return out
}
