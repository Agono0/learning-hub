/**
 * Screen reader announcement policy (spec 16.52 LNS-001). Pure helpers; the queue itself lives in
 * `a11y/wcag.ts` (`enqueueAnnouncement`, `dequeueAnnouncement`).
 */

/** A spoken message is at most this long. Longer text is cut at a word edge with an ellipsis. */
export const MAX_ANNOUNCEMENT_LENGTH = 120

export function clampAnnouncement(message: string, max = MAX_ANNOUNCEMENT_LENGTH): string {
  const text = message.replace(/\s+/g, ' ').trim()
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  const space = cut.lastIndexOf(' ')
  const head = space > max / 2 ? cut.slice(0, space) : cut
  return `${head.trimEnd()}…`
}
