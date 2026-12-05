/**
 * Onboarding tips: shown, silenced, replayed, reset (spec 13.1327 to 13.1339).
 *
 * A tip is one short piece of guidance attached to a named place in the app. Four rules decide what a
 * screen does with it, and they are the whole of this module:
 *
 * 1. A tip shows until it is silenced, and a silenced tip stays silent across reloads and devices
 *    (13.1328: the choice persists).
 * 2. A tip can be replayed on request: replay clears the silence and shows it once more (13.1328
 *    VOC-002, one action).
 * 3. One action resets every tip: every silenced tip comes back, and nothing else changes
 *    (13.1339 VOC-005 rule 3).
 * 4. Showing a tip is counted, so the screen can say how many are hidden rather than guessing.
 *
 * Pure: the caller passes the rows and the clock. The storage is `onboarding_tips` and the routes are
 * `apps/web/src/server/handlers/onboarding/tips`.
 */

/** The tips this build ships. A tip id that is not here has no copy, so it is never shown. */
export const TIP_IDS = [
  'workspace-welcome',
  'first-run-deck',
  'first-run-review',
  'first-run-focus',
] as const

export type TipId = (typeof TIP_IDS)[number]

/** One account's state for one tip, as stored. */
export interface TipState {
  tipId: string
  seenCount: number
  lastSeenAt: string | null
  silencedAt: string | null
}

/** The row a tip starts from: never shown, never silenced. */
export function emptyTip(tipId: string): TipState {
  return { tipId, seenCount: 0, lastSeenAt: null, silencedAt: null }
}

/** True when this build has copy for the tip. An unknown id is not shown, ever. */
export function isKnownTip(tipId: string): tipId is TipId {
  return (TIP_IDS as readonly string[]).includes(tipId)
}

/** Whether the tip shows now: it has copy, and it is not silenced. */
export function shouldShowTip(state: TipState | null | undefined): boolean {
  if (!state) return true
  return state.silencedAt === null && isKnownTip(state.tipId)
}

/** Record one showing. A count, not a flag, because "shown three times" and "shown once" differ. */
export function markSeen(state: TipState, nowIso: string): TipState {
  return { ...state, seenCount: state.seenCount + 1, lastSeenAt: nowIso }
}

/** Silence it for good. Silencing twice keeps the first time, so a double tap cannot move it. */
export function silenceTip(state: TipState, nowIso: string): TipState {
  if (state.silencedAt !== null) return state
  return { ...state, silencedAt: nowIso }
}

/**
 * Show it once more. Replay clears the silence and does not touch the count: the count says how often
 * the tip was put in front of the person, and a replay is a fresh showing, which `markSeen` records.
 */
export function replayTip(state: TipState): TipState {
  if (state.silencedAt === null) return state
  return { ...state, silencedAt: null }
}

/**
 * Reset every tip: each silenced tip comes back, and nothing else changes (VOC-005 rule 3). Tips that
 * were never silenced are returned as they were, so a reset cannot quietly rewrite a count.
 */
export function resetTips(states: readonly TipState[], nowIso: string): TipState[] {
  return states.map((s) =>
    s.silencedAt === null ? s : { ...s, silencedAt: null, lastSeenAt: nowIso },
  )
}

export interface TipSummary {
  /** Tips this build ships. */
  total: number
  /** Tips currently hidden by the person. */
  silenced: number
  /** Tips that have been shown at least once. */
  seen: number
}

/** What the reset line states before it runs: how many come back (13.1339 VOC-005). */
export function tipSummary(states: readonly TipState[]): TipSummary {
  const known = states.filter((s) => isKnownTip(s.tipId))
  return {
    total: TIP_IDS.length,
    silenced: known.filter((s) => s.silencedAt !== null).length,
    seen: known.filter((s) => s.seenCount > 0).length,
  }
}
