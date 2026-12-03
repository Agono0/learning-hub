/**
 * The browsing side of discovery (spec 26, DISC-037 to DISC-039).
 *
 * Browsing sends multicast questions on a bounded, doubling schedule so a busy
 * network stays quiet while a peer that just arrived still shows up quickly,
 * asks for unicast answers where that helps, and treats conflicting answers as
 * a signal rather than noise.
 *
 * The rules that matter:
 *
 * 1. Repetitions never come closer than one second apart and the interval never
 *    shrinks (RFC 6762, DISC-037 rule 1). A one-shot scan is a small fixed burst
 *    and then it relies on the cache (rule 3).
 * 2. Probes are QU questions so a defending host can answer by unicast, and the
 *    first question of a continuous browse may be QU to fill the cache; later
 *    repetitions are ordinary multicast questions so one answer serves every
 *    listener (DISC-038).
 * 3. A conflicting answer about our own name forces the rename path; a conflict
 *    between two other hosts marks the row ambiguous, and an ambiguous row never
 *    auto-connects (DISC-039).
 *
 * Nothing here talks to a socket: the caller turns these plans into packets.
 */

// ─── Query schedule (DISC-037) ──────────────────────────────────────────────

export type ScanMode = 'continuous' | 'oneshot'

/** Repetitions are at least a second apart (rule 1). */
export const QUERY_MIN_INTERVAL_MS = 1000
/** A one-shot scan sends at most this many questions (rule 3). */
export const ONESHOT_BURST_QUERIES = 3
/** A continuous browse sends this many questions before it waits for changes. */
export const CONTINUOUS_QUERY_BURST = 5

/** The next repetition delay: at least a second, and never shorter than before. */
export function repetitionDelayMs(previousMs: number): number {
  return Math.max(QUERY_MIN_INTERVAL_MS, Math.floor(previousMs) * 2)
}

/**
 * The absolute times to send questions, from `startAt`. Continuous doubles the
 * gap each time; a one-shot scan is a fixed burst one second apart and then
 * stops, leaving the cache to answer.
 */
export function planQuerySchedule(
  mode: ScanMode,
  opts: { startAt?: number; burst?: number } = {},
): number[] {
  const startAt = opts.startAt ?? 0
  if (mode === 'oneshot') {
    const burst = Math.max(1, Math.floor(opts.burst ?? ONESHOT_BURST_QUERIES))
    return Array.from({ length: burst }, (_, i) => startAt + i * QUERY_MIN_INTERVAL_MS)
  }
  const burst = Math.max(1, Math.floor(opts.burst ?? CONTINUOUS_QUERY_BURST))
  const times = [startAt]
  let delay = QUERY_MIN_INTERVAL_MS
  for (let i = 1; i < burst; i++) {
    times.push(times[i - 1]! + delay)
    delay = repetitionDelayMs(delay)
  }
  return times
}

// ─── Question kind (DISC-038) ───────────────────────────────────────────────

export type QuestionKind = 'qu' | 'multicast'

/**
 * Whether a question asks for a unicast response. Probes always do, the first
 * question of a continuous browse may, and everything after that is an ordinary
 * multicast question (rules 1 to 3).
 */
export function questionKind(opts: {
  mode: ScanMode
  index: number
  isProbe?: boolean
}): QuestionKind {
  if (opts.isProbe) return 'qu'
  if (opts.mode === 'continuous' && opts.index === 0) return 'qu'
  return 'multicast'
}

// ─── Answers and conflicts (DISC-039) ───────────────────────────────────────

export interface AnswerRecord {
  /** The instance name the answer claims, without the service suffix. */
  instanceName: string
  /** Record type, for example `TXT` or `SRV`. */
  type: string
  /** Record data, normalized to a comparable string. */
  rdata: string
  /** The host that answered. */
  sourceId: string
}

export type AnswerVerdict = 'consistent' | 'conflict-own-name' | 'ambiguous'

export interface BrowseState {
  /** Answers seen, keyed by name and type. */
  answers: Record<string, AnswerRecord[]>
}

export const emptyBrowseState = (): BrowseState => ({ answers: {} })

const answerKey = (answer: Pick<AnswerRecord, 'instanceName' | 'type'>): string =>
  `${answer.instanceName}\u0000${answer.type}`

/**
 * Records an answer and says what it means (DISC-039 rules 1 to 3).
 *
 * Identical data from a different host is fine: that is a proxy or a repeated
 * answer, not a conflict. Different data for the same name and type is a
 * conflict, which is our own rename problem when the name is ours and an
 * ambiguity to show the user when it is not.
 */
export function recordAnswer(
  state: BrowseState,
  answer: AnswerRecord,
  opts: { ownName: string },
): { state: BrowseState; verdict: AnswerVerdict } {
  const key = answerKey(answer)
  const existing = state.answers[key] ?? []
  const duplicate = existing.some((a) => a.rdata === answer.rdata)
  const nextAnswers = duplicate ? existing : [...existing, answer]
  const nextState: BrowseState = { ...state, answers: { ...state.answers, [key]: nextAnswers } }
  if (duplicate) return { state: nextState, verdict: 'consistent' }
  if (existing.length === 0) return { state: nextState, verdict: 'consistent' }
  const ownConflict =
    answer.instanceName === opts.ownName || existing.some((a) => a.instanceName === opts.ownName)
  return { state: nextState, verdict: ownConflict ? 'conflict-own-name' : 'ambiguous' }
}

/** A name with conflicting answers is ambiguous and is shown as such. */
export function isAmbiguous(state: BrowseState, instanceName: string): boolean {
  return Object.entries(state.answers).some(
    ([key, records]) =>
      key.startsWith(`${instanceName}\u0000`) && new Set(records.map((r) => r.rdata)).size > 1,
  )
}

export type PeerRowState = 'available' | 'ambiguous'

/**
 * An ambiguous row never auto-connects: the user picks a peer explicitly
 * (DISC-039 rule 4).
 */
export function peerMayAutoConnect(state: PeerRowState): boolean {
  return state === 'available'
}
