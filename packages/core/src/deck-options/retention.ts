/**
 * Per-deck desired retention (spec 02 SCH-003.1): the target recall a deck's
 * scheduler aims for, with the accepted range, the default and the
 * workload warning at the ends of the range.
 *
 * Pure: no database, no clock. The `decks.desired_retention` column is
 * nullable and means "inherit the learner's global setting"; `resolveDeckRetention`
 * applies that rule. Validation rejects a value outside 0.70 to 0.97 instead of
 * clamping it, so the settings form can point at the field. Messages are codes;
 * the screen translates them (EN and AR catalogs).
 *
 * Rules:
 * 1. Accepted range is 0.70 to 0.97 inclusive. Default 0.90.
 * 2. Values are stored to three decimal places (0.905 stays 0.905, 0.9049 becomes 0.905).
 * 3. Anything that is not a finite number is rejected as `not-a-number`.
 * 4. A value at either end of the range is accepted and carries a workload
 *    warning, so the learner sees the change in daily load before it applies.
 * 5. A stored deck value that fails validation is not used. The deck falls back
 *    to the global value or the default, and the result says so with
 *    `invalidDeckValue`, so the fallback is never silent.
 */

export const DECK_RETENTION_MIN = 0.7
export const DECK_RETENTION_MAX = 0.97
export const DECK_RETENTION_DEFAULT = 0.9

export type DeckRetentionWarning = 'low-end-of-range' | 'high-end-of-range' | null

export type DeckRetentionError = 'not-a-number' | 'out-of-range'

export type DeckRetentionResult =
  | { ok: true; value: number; warning: DeckRetentionWarning }
  | { ok: false; error: DeckRetentionError }

/** Round to three decimal places, the precision the settings form accepts. */
function toStored(v: number): number {
  return Math.round(v * 1000) / 1000
}

/**
 * Validate a deck's desired retention. `input` may be the raw form value
 * (a string from an input box) or a number; blank and non-numeric input is
 * `not-a-number`.
 */
export function validateDeckRetention(input: unknown): DeckRetentionResult {
  let n: number
  if (typeof input === 'number') n = input
  else if (typeof input === 'string' && input.trim() !== '') n = Number(input.trim())
  else return { ok: false, error: 'not-a-number' }
  if (!Number.isFinite(n)) return { ok: false, error: 'not-a-number' }
  const value = toStored(n)
  if (value < DECK_RETENTION_MIN || value > DECK_RETENTION_MAX) {
    return { ok: false, error: 'out-of-range' }
  }
  let warning: DeckRetentionWarning = null
  if (value === DECK_RETENTION_MIN) warning = 'low-end-of-range'
  else if (value === DECK_RETENTION_MAX) warning = 'high-end-of-range'
  return { ok: true, value, warning }
}

export type DeckRetentionSource = 'deck' | 'global' | 'default'

export type DeckRetentionResolution = {
  value: number
  source: DeckRetentionSource
  /**
   * True when a deck value is stored but fails validation. The value above
   * still comes from the global setting or the default, so scheduling goes on,
   * but the caller can show the learner that the deck's own value is ignored
   * and needs fixing. Never silent.
   */
  invalidDeckValue: boolean
}

/**
 * The retention a deck is scheduled with. A stored deck value wins; a null
 * deck value inherits the learner's global setting; with neither, the default.
 * An invalid stored deck value is not trusted: the result falls back to the
 * global value or the default, and `invalidDeckValue` is set so the fallback
 * is visible rather than silent.
 */
export function resolveDeckRetention(
  deckValue: number | null | undefined,
  globalValue: number | null | undefined,
): DeckRetentionResolution {
  const deck = deckValue == null ? null : validateDeckRetention(deckValue)
  if (deck && deck.ok) return { value: deck.value, source: 'deck', invalidDeckValue: false }
  const invalidDeckValue = deck !== null && !deck.ok
  const global = globalValue == null ? null : validateDeckRetention(globalValue)
  if (global && global.ok) return { value: global.value, source: 'global', invalidDeckValue }
  return { value: DECK_RETENTION_DEFAULT, source: 'default', invalidDeckValue }
}
