/**
 * CPA-005: incognito and private windows. Private access is off until the browser switch is on, a
 * private clip carries a mark the user sees and the export leaves out, and a private url never enters
 * the site list (spec 17.11).
 */
export interface PrivatePolicy {
  defaultOn: false
  switchOwnedBy: 'browser'
  explainedInOptions: true
}

export function privatePolicy(): PrivatePolicy {
  return { defaultOn: false, switchOwnedBy: 'browser', explainedInOptions: true }
}

/** Rule 2: the item carries a mark, and the mark is local. */
export function markPrivate(context: { incognito: boolean }): {
  privateContext: boolean
  staysLocal: boolean
  badgeTemplate: string | null
} {
  return {
    privateContext: context.incognito,
    staysLocal: context.incognito,
    badgeTemplate: context.incognito ? 'capture.a11y.access.privateBadge' : null,
  }
}

/** Rule 3: the mark is not exported unless the user asks for it. */
export function exportPrivateContext(includePrivate: boolean): boolean {
  return includePrivate
}

/** Rule 3 applied: the items an export carries. The switch defaults to false, so private items stay out. */
export function exportableItems<T extends { privateContext?: boolean | null }>(
  items: readonly T[],
  includePrivate = false,
): T[] {
  return exportPrivateContext(includePrivate)
    ? [...items]
    : items.filter((item) => item.privateContext !== true)
}

/** Rule 5: a private url never reaches the site access list. */
export function siteListEntry(context: { incognito: boolean; origin: string }): string | null {
  return context.incognito ? null : context.origin
}

/** Rule 7: a private marked item is refused by sync, with a message that says why. */
export function syncPrivateItem(privateContext: boolean): {
  allowed: boolean
  template: string | null
} {
  return privateContext
    ? { allowed: false, template: 'capture.a11y.access.privateSyncRefused' }
    : { allowed: true, template: null }
}

/** Rule 6: turning private access off deletes nothing already captured. */
export function turningPrivateOff(): { deletesItems: false } {
  return { deletesItems: false }
}
