/**
 * When the offline banner should speak (spec 16.76 UIC-003 rule 7).
 *
 * The banner is visual: a screen reader user who is not on that part of the page never learns the
 * connection dropped. It announces once when it appears, and not again while it stays on screen,
 * because the banner reappears on every drop and a flapping connection would otherwise repeat
 * itself. Dismissing is the user saying they know, so a dismissal ends the announcement for that
 * drop as well.
 */
/**
 * The message to announce for this change of visibility, or null when there is nothing to say.
 * Only the transition into a visible banner speaks; staying visible or hidden is silent.
 *
 * Two booleans rather than two objects: the only caller passed the same shape twice, with "offline"
 * carrying "visible" and "dismissed" hardcoded false on both sides, so the dismissed branch was dead
 * and two same-typed parameters could not catch a caller passing them in the wrong order.
 */
export function announcementForVisibility(
  wasVisible: boolean,
  isVisible: boolean,
  message: string,
): string | null {
  if (wasVisible || !isVisible) return null
  const text = message.trim()
  return text ? text : null
}
