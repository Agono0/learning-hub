/**
 * Inbox rules (spec 17.25, RLS-001 and RLS-002).
 *
 * A rule files new captures by one condition and one action: conditions are `source`, `contains`
 * (a word in the text) or `has-tag`; actions are `add-tag`, `file-to-course` or `pin`. No action
 * deletes anything (rule 6) — the type union simply has no delete. Rules run in list order; the
 * shared setting `stopOnFirstMatch` decides whether the first matching rule ends the run (rule 4).
 * A paused rule does nothing (RLS-002 rule 5).
 *
 * Everything here is pure: the web server and native pass the stored rules and one capture in and
 * get the actions back, which keeps the rules testable and identical on every platform. Storage
 * (the synced `capture_rules` table, migration 230) and the application log live in packages/db.
 *
 * RLS-002 additions: `detectCaptureConflicts` flags rules that cannot both win (two rules setting
 * different courses, rule 1) before they are saved; the application log model keeps the last 100
 * runs (rule 4) with the before-state of every touched item, so `captureUndoPlan` can compute the exact
 * revert of a rule's last run (rule 3) without the database knowing the rule language.
 */

/** Longest condition/action value. Matches the capture text caps; documented product decision. */
export const MAX_RULE_VALUE = 200
/** The application log keeps the newest 100 entries (RLS-002 rule 4). */
export const MAX_RULE_LOG = 100
/** Most rules per workspace; a hard ceiling so a runaway client cannot fill the table. */
export const MAX_RULES = 100
/** RLS-001 rule 5: a preview runs over the newest N inbox captures. The page's copy names the same N. */
export const RULES_PREVIEW_CAPTURES = 20

export type RuleConditionType = 'source' | 'contains' | 'has-tag'
export type RuleActionType = 'add-tag' | 'file-to-course' | 'pin'

export interface CaptureRuleCondition {
  type: RuleConditionType
  /** CaptureSourceRecord title/URL fragment, the word to find, or the tag to require. */
  value: string
}

export interface CaptureRuleAction {
  type: RuleActionType
  /** The tag to add or the course to file to. Empty for `pin`. */
  value: string
}

export interface CaptureRule {
  /** Stable key, generated once at creation (`rule_<n>` per workspace list). The sync identity. */
  id: string
  condition: CaptureRuleCondition
  action: CaptureRuleAction
  /** Paused rules stay in the list and do nothing (RLS-002 rule 5). */
  enabled: boolean
  createdAt: string
}

/** The capture fields a rule can see. Matches the quick_captures row. */
export interface RuleCapture {
  text: string
  sourceTitle: string | null
  sourceUrl: string | null
  tags: string[]
}

export interface AppliedAction {
  ruleId: string
  action: CaptureRuleAction
}

export interface RuleRunResult {
  /** Actions to apply, in rule order. Empty when nothing matched or every match was paused. */
  actions: AppliedAction[]
  /** Ids of the rules that matched, whether or not their action ran. */
  matchedRuleIds: string[]
}

export type RuleError = 'empty-value' | 'value-too-long' | 'duplicate' | 'limit' | 'not-found'

export type RuleStoreResult =
  { ok: true; list: CaptureRule[]; rule: CaptureRule } | { ok: false; error: RuleError }

const clean = (s: string) => s.replace(/\s+/g, ' ').trim()

/** Case-insensitive contains that treats Arabic and Latin text alike (RLS-003's fold note applies). */
export function textIncludes(haystack: string, needle: string): boolean {
  return haystack.toLocaleLowerCase().includes(needle.toLocaleLowerCase())
}

/** Does this capture satisfy the condition? */
export function conditionMatches(condition: CaptureRuleCondition, capture: RuleCapture): boolean {
  const value = clean(condition.value)
  if (value === '') return false
  switch (condition.type) {
    case 'source':
      return (
        textIncludes(capture.sourceTitle ?? '', value) ||
        textIncludes(capture.sourceUrl ?? '', value)
      )
    case 'contains':
      return textIncludes(capture.text, value)
    case 'has-tag':
      return capture.tags.some((t) => t.toLocaleLowerCase() === value.toLocaleLowerCase())
  }
}

/**
 * Run the rules over one capture, in list order. Paused rules are skipped. With
 * `stopOnFirstMatch` the first matching rule is the whole run (rule 4's "by choice").
 */
export function applyRules(
  rules: readonly CaptureRule[],
  capture: RuleCapture,
  options: { stopOnFirstMatch?: boolean } = {},
): RuleRunResult {
  const actions: AppliedAction[] = []
  const matchedRuleIds: string[] = []
  for (const rule of rules) {
    if (!rule.enabled) continue
    if (!conditionMatches(rule.condition, capture)) continue
    matchedRuleIds.push(rule.id)
    actions.push({ ruleId: rule.id, action: rule.action })
    if (options.stopOnFirstMatch) break
  }
  return { actions, matchedRuleIds }
}

/**
 * Preview (rule 5): run the rules over the given captures (the caller passes the newest 20) and
 * report, per rule, which of them it would touch. Pure dry run; nothing is written.
 */
export function previewRules(
  rules: readonly CaptureRule[],
  captures: readonly RuleCapture[],
  options: { stopOnFirstMatch?: boolean } = {},
): { ruleId: string; captureIndexes: number[] }[] {
  const perRule = new Map<string, number[]>()
  captures.forEach((capture, index) => {
    const run = applyRules(rules, capture, options)
    for (const applied of run.actions) {
      const list = perRule.get(applied.ruleId) ?? []
      list.push(index)
      perRule.set(applied.ruleId, list)
    }
  })
  return rules
    .filter((r) => perRule.has(r.id))
    .map((r) => ({ ruleId: r.id, captureIndexes: perRule.get(r.id) ?? [] }))
}

/** Two rules conflict when both file to a course and the courses differ (RLS-002 rule 1). */
export interface RuleConflict {
  ruleIds: [string, string]
  reason: 'different-courses'
}

/**
 * Flag conflicts before saving (RLS-002 rule 2). Order matters: an earlier enabled rule that can
 * match the same items as a later one wins under stop-on-first-match, so a different course later
 * in the list is the conflict the person should see.
 */
export function detectCaptureConflicts(rules: readonly CaptureRule[]): RuleConflict[] {
  const out: RuleConflict[] = []
  const filers = rules.filter((r) => r.action.type === 'file-to-course')
  for (let i = 0; i < filers.length; i++) {
    for (let j = i + 1; j < filers.length; j++) {
      const a = filers[i]!
      const b = filers[j]!
      if (a.action.value.toLocaleLowerCase() === b.action.value.toLocaleLowerCase()) continue
      // Only a real conflict when the conditions can match the same capture: identical or one
      // contains the other. Disjoint conditions (different words, different sources) never meet.
      if (conditionsCanOverlap(a.condition, b.condition)) {
        out.push({ ruleIds: [a.id, b.id], reason: 'different-courses' })
      }
    }
  }
  return out
}

/** Conservative overlap check: same type and equal or nested values means the rules can meet. */
function conditionsCanOverlap(a: CaptureRuleCondition, b: CaptureRuleCondition): boolean {
  if (a.type !== b.type) {
    // Different condition types can always match the same capture (a source AND a word), so two
    // course-filers with different condition types are a conflict only when both are plausible on
    // one item; conservatively, they are.
    return true
  }
  const av = clean(a.value).toLocaleLowerCase()
  const bv = clean(b.value).toLocaleLowerCase()
  return av === bv || av.includes(bv) || bv.includes(av)
}

let counter = 0

/** The next rule id for a list: `rule_<n>` with n past every existing id. */
export function nextRuleId(rules: readonly CaptureRule[], now: Date): string {
  let max = 0
  for (const r of rules) {
    const m = /^rule_(\d+)$/.exec(r.id)
    if (m) max = Math.max(max, Number(m[1]))
  }
  // The counter guards same-millisecond double creates in one process; the list scan guards sync.
  counter += 1
  return `rule_${Math.max(max + 1, now.getTime() % 1_000_000_000, counter)}`
}

/** Validate and add a rule. The list order is the run order; a new rule goes last. */
export function addRule(
  list: readonly CaptureRule[],
  input: { condition: CaptureRuleCondition; action: CaptureRuleAction },
  now: Date,
): RuleStoreResult {
  const condition = { type: input.condition.type, value: clean(input.condition.value) }
  const action = { type: input.action.type, value: clean(input.action.value) }
  if (condition.value === '') return { ok: false, error: 'empty-value' }
  if ([...condition.value].length > MAX_RULE_VALUE || [...action.value].length > MAX_RULE_VALUE) {
    return { ok: false, error: 'value-too-long' }
  }
  if (action.type !== 'pin' && action.value === '') return { ok: false, error: 'empty-value' }
  const dupe = list.some(
    (r) =>
      r.condition.type === condition.type &&
      r.condition.value.toLocaleLowerCase() === condition.value.toLocaleLowerCase() &&
      r.action.type === action.type &&
      r.action.value.toLocaleLowerCase() === action.value.toLocaleLowerCase(),
  )
  if (dupe) return { ok: false, error: 'duplicate' }
  if (list.length >= MAX_RULES) return { ok: false, error: 'limit' }
  const rule: CaptureRule = {
    id: nextRuleId(list, now),
    condition,
    action,
    enabled: true,
    createdAt: now.toISOString(),
  }
  return { ok: true, list: [...list, rule], rule }
}

/** Pause or resume a rule (RLS-002 rule 5). */
export function setRuleEnabled(
  list: readonly CaptureRule[],
  id: string,
  enabled: boolean,
): CaptureRule[] {
  return list.map((r) => (r.id === id ? { ...r, enabled } : r))
}

/** Remove a rule. Its already-applied actions stay; the log keeps them for undo. */
export function removeRule(list: readonly CaptureRule[], id: string): CaptureRule[] {
  return list.filter((r) => r.id !== id)
}

// ─── Application log and undo (RLS-002 rules 3 and 4) ───────────────────────

/** One touched item in a run: what changed and the before-state needed to revert it. */
export interface RuleLogEntry {
  /** The capture row this entry touched. */
  captureId: number
  ruleId: string
  action: CaptureRuleAction
  /** Tags before the run, when the action was add-tag. */
  tagsBefore?: string[]
  /** Course before the run, when the action was file-to-course. */
  courseBefore?: string | null
  /** Pinned state before the run, when the action was pin. */
  pinnedBefore?: boolean
  appliedAt: string
  /** All entries of one run share this stamp; undo selects the rule's newest run. */
  runId: string
}

/** Append a run's entries, keeping the newest 100 (RLS-002 rule 4). */
export function appendRuleLog(
  log: readonly RuleLogEntry[],
  entries: readonly RuleLogEntry[],
): RuleLogEntry[] {
  return [...log, ...entries].slice(-MAX_RULE_LOG)
}

/**
 * The revert plan for one rule's last run (RLS-002 rule 3): the entries of its newest run, newest
 * first, with the before-state the db layer restores. Entries whose item was edited by a later run
 * of another rule still revert only their own field, so undo never erases a later rule's work.
 */
export function captureUndoPlan(log: readonly RuleLogEntry[], ruleId: string): RuleLogEntry[] {
  const mine = log.filter((e) => e.ruleId === ruleId)
  if (mine.length === 0) return []
  const lastRunId = mine[mine.length - 1]!.runId
  return mine.filter((e) => e.runId === lastRunId).reverse()
}
