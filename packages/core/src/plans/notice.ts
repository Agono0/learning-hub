/**
 * Limit-change notices (LIM-003, spec 15.10): an affected owner is told
 * about a limit change before it takes effect, in plain words, with the date
 * and the action available — and is not told again on every visit.
 *
 * Delivery goes through the workspace's notification channel (the existing
 * notification center); this module owns the content, the audience and the
 * frequency rules, never the transport:
 * - The notice states what changes, from which value to which, on which
 *   date, and what the owner can do (rule 1). It links to the affected
 *   meter on the usage screen (rule 8).
 * - Only workspaces the change actually affects are notified, computed from
 *   the meters and the grandfathering rule (rule 3). A change that affects
 *   nobody sends nothing, and the absence is recorded so a later question
 *   has an answer (rule 4).
 * - A second notice is sent only if the date changed, and the date change is
 *   the stated reason (rule 5).
 * - No scare phrase, no countdown, no pricing claim the billing system does
 *   not support (rule 6). The wording is reviewed product copy built once
 *   here (rule 7), not generated per send.
 * - A notice for a limit raise is optional and off by default (rule 10).
 */

import { UNLIMITED, type LimitValue } from './limits'

/** The content of one notice (rule 1). */
export interface LimitChangeNotice {
  limitKey: string
  oldValue: LimitValue
  newValue: LimitValue
  effectiveDate: string
  /** Plain-words body; translated at render time (rule 7). */
  body: string
  /** The affected meter on the usage screen (rule 8). */
  meterHref: string
  /** Why this notice went out: the change itself, or a moved date (rule 5). */
  cause: 'scheduled' | 'date-changed'
}

/**
 * Build the notice body (rules 1, 6). Deliberately flat wording: no "act
 * now", no countdown, no price.
 */
export function buildNotice(opts: {
  limitKey: string
  oldValue: LimitValue
  newValue: LimitValue
  effectiveDate: string
  cause: 'scheduled' | 'date-changed'
}): LimitChangeNotice {
  const { limitKey, oldValue, newValue, effectiveDate, cause } = opts
  const fmt = (v: LimitValue) => (v === UNLIMITED ? 'unlimited' : String(v))
  const dateChanged =
    cause === 'date-changed' ? ' The date for this change moved; this notice has the new date.' : ''
  return {
    limitKey,
    oldValue,
    newValue,
    effectiveDate,
    cause,
    body:
      `On ${effectiveDate}, the ${limitKey} limit on your plan changes from ${fmt(oldValue)} ` +
      `to ${fmt(newValue)}. If your usage is above the new limit on that date, your workspace ` +
      `keeps its current limit until a stated date; your usage screen shows your number.` +
      dateChanged,
    meterHref: `/usage?limit=${encodeURIComponent(limitKey)}`,
  }
}

/**
 * The audience for a change (rule 3): workspaces whose current usage exceeds
 * the new value on the notice date (they will be refused or grandfathered)
 * plus, for a lowering, workspaces inside the near band of the new value.
 * Workspaces under the band are not interrupted.
 */
export function affectedWorkspaces(opts: {
  newValue: LimitValue
  nearShare: number
  usageByWorkspace: Readonly<Record<string, number>>
}): string[] {
  const { newValue, nearShare, usageByWorkspace } = opts
  if (newValue === UNLIMITED) return [] // a raise to unlimited affects nobody (rule 10)
  const floor = newValue * nearShare
  return Object.entries(usageByWorkspace)
    .filter(([, usage]) => usage >= floor)
    .map(([workspaceId]) => workspaceId)
    .sort()
}

/**
 * Whether to send for this change at all (rule 10): lowerings always
 * notify; raises only when the operator explicitly asks, and a raise to
 * unlimited never does.
 */
export function shouldNotify(opts: {
  oldValue: LimitValue
  newValue: LimitValue
  notifyOnRaise?: boolean
}): boolean {
  const { oldValue, newValue, notifyOnRaise = false } = opts
  const lowers =
    oldValue === UNLIMITED ? newValue !== UNLIMITED : newValue !== UNLIMITED && newValue < oldValue
  if (lowers) return true
  if (!notifyOnRaise) return false
  return newValue !== UNLIMITED
}

/**
 * The frequency rule (rule 5): given the notice records already sent for
 * this change, decide whether this send goes out. A first send always does;
 * a repeat only when the effective date changed since the last send, and
 * then with `date-changed` as its cause.
 */
export function decideNoticeSend(opts: { sentDates: readonly string[]; effectiveDate: string }): {
  send: boolean
  cause: 'scheduled' | 'date-changed'
} {
  const { sentDates, effectiveDate } = opts
  if (sentDates.length === 0) return { send: true, cause: 'scheduled' }
  const last = sentDates[sentDates.length - 1]
  if (last !== effectiveDate) return { send: true, cause: 'date-changed' }
  return { send: false, cause: 'scheduled' }
}

/** Dismissal is remembered per admin (rule 2). */
export interface NoticeDismissal {
  workspaceId: string
  adminId: string
  /** Identifies the change: limit key + effective date. */
  changeKey: string
  dismissedAt: string
}

export function changeKeyOf(limitKey: string, effectiveDate: string): string {
  return `${limitKey}@${effectiveDate}`
}

export function noticeVisibleFor(
  notice: LimitChangeNotice,
  dismissals: readonly NoticeDismissal[],
  adminId: string,
): boolean {
  const key = changeKeyOf(notice.limitKey, notice.effectiveDate)
  return !dismissals.some((d) => d.adminId === adminId && d.changeKey === key)
}
