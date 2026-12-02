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
 * Whether the banner was visible before this change and whether it is visible now, named for what
 * they are.
 *
 * One object rather than two positional booleans: the only caller used to pass the same shape twice,
 * with "offline" carrying "visible" and "dismissed" hardcoded false on both sides, so the dismissed
 * branch was dead - and two booleans of the same type in a row are a swap hazard, while two named
 * fields cannot be swapped without a type error.
 */
export interface BannerVisibility {
  wasVisible: boolean
  isVisible: boolean
}

/**
 * The message to announce for this change of visibility, or null when there is nothing to say.
 * Only the transition into a visible banner speaks; staying visible or hidden is silent.
 */
export function announcementForVisibility(
  { wasVisible, isVisible }: BannerVisibility,
  message: string,
): string | null {
  if (wasVisible || !isVisible) return null
  const text = message.trim()
  return text ? text : null
}
