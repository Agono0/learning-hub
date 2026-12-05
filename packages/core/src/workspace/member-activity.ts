/**
 * Member activity in the member list (spec 15.101, MLA-001 and MLA-002).
 *
 * A coarse last-active marker: a day, then a week, then a month as it ages. It exists so an owner can see
 * drift before a seat decision, and it stops there: nothing in the product deactivates, demotes or nags a
 * member for inactivity, and the export carries no finer value than the screen shows.
 */

/** The coarseness steps, in order. A day is the finest value that exists (MLA-001 rule 2). */
export const ACTIVITY_STEPS = ['day', 'week', 'month'] as const

export type ActivityStep = (typeof ACTIVITY_STEPS)[number]

/** Past this many days the marker is a week; past the second, a month. */
export const WEEK_AFTER_DAYS = 7
export const MONTH_AFTER_DAYS = 30

/** Who may see a member's marker (MLA-001 rule 4): the owner, admins, and the member themselves. */
export const ACTIVITY_VIEWER_ROLES = ['owner', 'admin', 'self'] as const

export type ActivityViewer = (typeof ACTIVITY_VIEWER_ROLES)[number]

export interface ActivityMarker {
  /** The day the member last acted, as YYYY-MM-DD in the workspace's zone. */
  lastActiveDay: string
  step: ActivityStep
  /** Days since that day, floored, at read time. */
  daysAgo: number
  /** The words the screen shows, which are the coarsest true statement. */
  label: string
}

function dayNumber(day: string): number {
  const [y, m, d] = day.split('-').map(Number)
  return Math.floor(Date.UTC(y, (m ?? 1) - 1, d ?? 1) / 86_400_000)
}

/**
 * Read the marker. `today` is passed in rather than read from the clock, so the function is pure and a test
 * can cross the week and month boundaries without waiting.
 */
export function readActivityMarker(input: {
  lastActiveDay: string
  today: string
}): ActivityMarker {
  const daysAgo = Math.max(0, dayNumber(input.today) - dayNumber(input.lastActiveDay))
  const step: ActivityStep =
    daysAgo >= MONTH_AFTER_DAYS ? 'month' : daysAgo >= WEEK_AFTER_DAYS ? 'week' : 'day'
  const label =
    step === 'day'
      ? daysAgo === 0
        ? 'Today'
        : daysAgo === 1
          ? 'Yesterday'
          : `${daysAgo} days ago`
      : step === 'week'
        ? `${Math.floor(daysAgo / 7)} weeks ago`
        : `${Math.floor(daysAgo / 30)} months ago`
  return { lastActiveDay: input.lastActiveDay, step, daysAgo, label }
}

/** The marker's definition, stated where the marker is shown (MLA-001 rule 1). */
export const ACTIVITY_TOOLTIP =
  'Last day this member did anything in this workspace: a read, a write or a sign-in.'

/** A viewer sees the marker only in the roles the rule names; peers never see each other's (rule 4). */
export function canSeeActivity(input: {
  viewer: ActivityViewer
  viewerMemberId: string
  subjectMemberId: string
}): boolean {
  if (input.viewer === 'owner' || input.viewer === 'admin') return true
  return input.viewerMemberId === input.subjectMemberId
}

/**
 * The export carries the coarse value and says so (rule 7). An export that sharpens what the screen blurs is
 * a leak with a download button, so the finest thing a file may contain is the same label the screen shows.
 */
export function exportActivityCell(marker: ActivityMarker): { value: string; note: string } {
  return {
    value: marker.label,
    note: 'Rounded to the same coarseness as the member list. No finer activity is exported.',
  }
}

/** MLA-002: no automatic action exists. This is the whole surface of the rule, as data a test can read. */
export const AUTOMATIC_ACTIONS_ON_INACTIVITY: readonly string[] = []

/** The one sentence that keeps two features from disagreeing about what quiet means (rule 9). */
export const DORMANT_SIGNAL_SOURCE = 'workspace_members.last_active_day'

/** A member may read what the tool says about them (rule 8). */
export function selfView(marker: ActivityMarker): { label: string; definition: string } {
  return { label: marker.label, definition: ACTIVITY_TOOLTIP }
}
