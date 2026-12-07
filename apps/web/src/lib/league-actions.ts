/**
 * The write-then-refresh sequence behind the leagues page, as plain logic.
 *
 * Two rules the page used to break:
 * - a failed write must never look like a success, so a caller only clears a field or closes a
 *   duel when `ok` is true;
 * - a refresh that throws AFTER the write landed is not a failed write. Saying "failed" there
 *   invites a retry of a score or an answer that is already stored.
 */

export interface ActionResult<R> {
  /** True only when the write landed and the server did not refuse it. */
  ok: boolean
  /** The write request itself resolved (it may still have been refused by `check`). */
  written: boolean
  /** The write landed but reading the lists afterwards failed. */
  refreshFailed: boolean
  /** The refusal text from `check`, when the server answered but did nothing. */
  refusal: string | null
  /** What the write threw, when it did not land. */
  error: unknown
  response: R | undefined
}

export async function performAction<R>(steps: {
  write: () => Promise<R>
  refresh: () => Promise<void>
  /** Returns text when a resolved answer means nothing was recorded; null when it did. */
  check?: (response: R) => string | null
}): Promise<ActionResult<R>> {
  let response: R
  try {
    response = await steps.write()
  } catch (error) {
    return {
      ok: false,
      written: false,
      refreshFailed: false,
      refusal: null,
      error,
      response: undefined,
    }
  }
  const refusal = steps.check ? steps.check(response) : null
  if (refusal !== null) {
    return { ok: false, written: true, refreshFailed: false, refusal, error: null, response }
  }
  let refreshFailed = false
  try {
    await steps.refresh()
  } catch {
    refreshFailed = true
  }
  return { ok: true, written: true, refreshFailed, refusal: null, error: null, response }
}

/**
 * A count typed into a text field. Empty means "not given". Anything that is not a plain
 * non-negative whole number is refused instead of being turned into NaN, which JSON writes as null.
 */
export function parseWholeCount(text: string): { ok: true; value: number | null } | { ok: false } {
  const trimmed = text.trim()
  if (trimmed === '') return { ok: true, value: null }
  if (!/^\d{1,9}$/.test(trimmed)) return { ok: false }
  return { ok: true, value: Number(trimmed) }
}

/** True when a response from the points action says a player was credited. */
export function pointsAwarded(response: unknown): boolean {
  return (
    typeof response === 'object' &&
    response !== null &&
    (response as { awarded?: unknown }).awarded === true
  )
}
