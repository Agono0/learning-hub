/**
 * When the offline banner should speak (spec 16.76 UIC-003 rule 7).
 *
 * The banner is visual: a screen reader user who is not on that part of the page never learns the
 * connection dropped. It announces once when it appears, and not again while it stays on screen,
 * because the banner reappears on every drop and a flapping connection would otherwise repeat
 * itself. Dismissing is the user saying they know, so a dismissal ends the announcement for that
 * drop as well.
 */
export interface BannerVisibility {
  offline: boolean
  dismissed: boolean
}

/**
 * The message to announce for this change of visibility, or null when there is nothing to say.
 * Only the transition into a visible banner speaks; staying visible or hidden is silent.
 */
export function announcementForVisibility(
  previous: BannerVisibility,
  next: BannerVisibility,
  message: string,
): string | null {
  const wasVisible = previous.offline && !previous.dismissed
  const isVisible = next.offline && !next.dismissed
  if (wasVisible || !isVisible) return null
  const text = message.trim()
  return text ? text : null
}
