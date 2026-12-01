/**
 * The browser tab's title while an ambient focus session runs (AMB-12200).
 *
 * A session's time belongs in the tab so it is readable from another tab. The
 * rules are narrow on purpose: the figure never appears twice, the app's own
 * name never leaves the title, a scene's name never enters it, and nothing is
 * shown once the session ends - not even a zero. Breaks are the caller's
 * business: pass the focus remaining, never a break's.
 */
export const APP_TAB_TITLE = 'Learning HUB'

/**
 * Minutes and seconds, the same figure the session plate shows, so the tab and
 * the screen can never disagree. Seconds are floored: a title that rounds up
 * would show a time that has not happened yet.
 */
export function formatSessionTitleTime(remainingSeconds: number): string {
  const total = Math.max(0, Math.floor(remainingSeconds))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

/**
 * The title to write, or the app's own name when nothing should be shown (no
 * session, or a session at zero).
 */
export function sessionTitle(remainingSeconds: number | null | undefined): string {
  if (remainingSeconds === null || remainingSeconds === undefined) return APP_TAB_TITLE
  if (!Number.isFinite(remainingSeconds) || remainingSeconds <= 0) return APP_TAB_TITLE
  return `${formatSessionTitleTime(remainingSeconds)} · ${APP_TAB_TITLE}`
}

/** True while a session's time should be in the title. */
export function sessionTitleActive(remainingSeconds: number | null | undefined): boolean {
  return (
    remainingSeconds !== null &&
    remainingSeconds !== undefined &&
    Number.isFinite(remainingSeconds) &&
    remainingSeconds > 0
  )
}
