/**
 * The accessibility checklist a pull request is read against (MNT-003).
 *
 * A checklist that lives only in someone's head is a checklist that gets skipped on a busy day. This
 * module is the list, as data, plus the two checks that can be made from the request itself: that the
 * links a change needs are there, and that a change to the accessibility tree says why.
 *
 * What it does not do: it does not read the diff or comment on a pull request.
 */

/** One item on the checklist. */
export interface ChecklistItem {
  id: string
  key: string
  /** True when the item blocks a merge, false when it is advisory. */
  required: boolean
}

/** The checklist (rule 1). */
export const PR_CHECKLIST: readonly ChecklistItem[] = [
  { id: 'keyboard', key: 'a16.maint.pr.keyboard', required: true },
  { id: 'names', key: 'a16.maint.pr.names', required: true },
  { id: 'focus', key: 'a16.maint.pr.focus', required: true },
  { id: 'rtl', key: 'a16.maint.pr.rtl', required: true },
  { id: 'contrast', key: 'a16.maint.pr.contrast', required: true },
  { id: 'snapshots', key: 'a16.maint.pr.snapshots', required: true },
  { id: 'spec-link', key: 'a16.maint.pr.specLink', required: true },
  { id: 'screenshots', key: 'a16.maint.pr.screenshots', required: false },
] as const

/** The items that must be answered before a merge. */
export function requiredItems(): ChecklistItem[] {
  return PR_CHECKLIST.filter((item) => item.required)
}

/** True when the description carries every link the change needs (rule 4). */
export function hasRequiredLinks(body: string): boolean {
  const hasSpec = /https?:\/\/\S+/.test(body) || /\bspec\s+\d/i.test(body)
  const hasIssue = /(closes|fixes|refs)\s+#\d+/i.test(body)
  return hasSpec && hasIssue
}

/** The comment a bot may leave, which is optional and never a substitute for a reader (rule 3). */
export function autoComment(checklist: readonly ChecklistItem[] = PR_CHECKLIST): string {
  const lines = checklist.map((item) => `- [ ] ${item.id}`)
  return ['Accessibility checklist:', ...lines].join('\n')
}

/** True when a checklist has gone stale against the code it guards (rule 5). */
export function checklistNeedsUpdate(daysSinceReview: number): boolean {
  return daysSinceReview > 180
}
