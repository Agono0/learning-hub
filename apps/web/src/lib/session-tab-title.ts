/**
 * The tab title rule for a running focus session (spec 08 ambient focus, AMB-12200 to AMB-12202).
 * The time is added after the title the page already has, and only while a focus block runs.
 * A break, an ended session and a page with no session never show a figure.
 */

export const SESSION_CLOCK_SEPARATOR = ' · '

/** The suffix this app adds to the title for a clock, or null when no figure is shown. */
export function sessionClockSuffix(clock: string | null): string | null {
  return clock ? `${SESSION_CLOCK_SEPARATOR}${clock}` : null
}

/**
 * The title as the page set it, without the suffix this rule added last time. Removing the old
 * suffix first means the figure is never shown twice (AMB-12200 rule 1).
 */
export function baseTitleOf(title: string, previousSuffix: string | null): string {
  if (previousSuffix && title.endsWith(previousSuffix)) {
    return title.slice(0, -previousSuffix.length)
  }
  return title
}

/** The title to show now: the page's own title with the session figure after it, if any. */
export function sessionTabTitle(baseTitle: string, clock: string | null): string {
  const suffix = sessionClockSuffix(clock)
  return suffix ? `${baseTitle}${suffix}` : baseTitle
}
