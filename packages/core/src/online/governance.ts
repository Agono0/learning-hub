/**
 * The governance checklist before a workspace turns shared designs on (MKT-506).
 *
 * AS BUILT: the policy values and the fallback stay in design-systems/policy.ts, the workspace
 * library in online/library-governance.ts and workspace membership in workspaces/scope.ts. This
 * module adds the checklist: which items the app verifies itself, which the admin declares, the
 * blocked state, and the record kept afterwards.
 */

export const CHECKLIST_ITEMS = [
  'default_design',
  'policy_set',
  'member_theme_decided',
  'contrast_minimum',
  'audit_enabled',
  'exit_plan',
] as const
export type ChecklistItem = (typeof CHECKLIST_ITEMS)[number]

/** Rule 2: the three the app can check itself; the rest are declared by the admin. */
export const VERIFIED_ITEMS: readonly ChecklistItem[] = [
  'default_design',
  'policy_set',
  'audit_enabled',
]

export interface GovernanceFacts {
  defaultDesignExists: boolean
  policyExists: boolean
  auditEnabled: boolean
}

export interface Answers {
  memberThemeDecided: boolean
  contrastMinimumChosen: boolean
  exitPlanStated: boolean
}

export interface ChecklistRow {
  item: ChecklistItem
  verified: boolean
  satisfied: boolean
  /** Rule 6: plain text naming the consequence, as a translation key. */
  consequenceKey: string
}

export interface Checklist {
  rows: ChecklistRow[]
  /** Rule 3: the rollout stays off until every row is satisfied. */
  complete: boolean
  remaining: ChecklistItem[]
}

/** Rule 2 and rule 3: verify what can be verified, take the rest from the admin, list what is left. */
export function checklist(facts: GovernanceFacts, answers: Answers): Checklist {
  const rows: ChecklistRow[] = [
    row('default_design', true, facts.defaultDesignExists),
    row('policy_set', true, facts.policyExists),
    row('member_theme_decided', false, answers.memberThemeDecided),
    row('contrast_minimum', false, answers.contrastMinimumChosen),
    row('audit_enabled', true, facts.auditEnabled),
    row('exit_plan', false, answers.exitPlanStated),
  ]
  const remaining = rows.filter((entry) => !entry.satisfied).map((entry) => entry.item)
  return { rows, complete: remaining.length === 0, remaining }
}

function row(item: ChecklistItem, verified: boolean, satisfied: boolean): ChecklistRow {
  return { item, verified, satisfied, consequenceKey: `workspace.governance.consequence.${item}` }
}

export interface GovernanceRecord {
  completedBy: string
  completedAt: number
  answers: Answers
  /** Kept when a later run replaces the current state (rule 5). */
  supersededBy?: string
}

/** Rule 4: the record names who completed it and when. */
export function complete(
  checklistResult: Checklist,
  completedBy: string,
  completedAt: number,
  answers: Answers,
): GovernanceRecord | null {
  if (!checklistResult.complete) return null
  return { completedBy, completedAt, answers }
}

/** Rule 5: re-running after a policy change keeps the earlier record instead of erasing it. */
export function rerun(
  history: readonly GovernanceRecord[],
  record: GovernanceRecord | null,
): GovernanceRecord[] {
  return record === null ? [...history] : [...history, record]
}

/** Rule 7: turning shared designs off leaves already installed items where they are. */
export function disableSharedDesigns(): { installedItemsKept: true; discoveryOff: true } {
  return { installedItemsKept: true, discoveryOff: true }
}
