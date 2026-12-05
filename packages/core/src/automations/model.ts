/**
 * The automation rule model (AUE-001, spec 14.5).
 *
 * A rule is ONE trigger, an optional list of conditions that must all hold, and an
 * ordered list of actions. It belongs to one workspace and has an owner; every write it
 * makes is attributed to that owner and limited by that owner's permissions.
 *
 * This module owns the record shape, the stated limits and `validateRule`, which is the
 * single gate the builder, the API and the importer all pass through. Trigger payload
 * shapes live in `triggers.ts`, condition evaluation in `conditions.ts`, the closed action
 * list in `actions.ts`, and running in `runner.ts`.
 */
import { mailRule, namesMailEvent } from '../capture/mail-policy'
import { CONDITION_OPERATORS, type ConditionOperator } from '../forms/conditions'

/** Error with a stable machine code (API-005), the same style as `FormError`. */
export class AutomationError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'AutomationError'
  }
}

/** Stated limits (`proposal` values, shown in the builder). Hitting one names the limit. */
export const AUTOMATION_LIMITS = {
  nameChars: 120,
  descriptionChars: 2000,
  conditions: 10,
  actions: 20,
  /** A stored string value (a condition value or an action parameter), in characters. */
  valueChars: 2000,
  /** Rules one workspace may hold before a plan limit is consulted. */
  rulesPerWorkspace: 200,
} as const

export type TriggerKind = 'event' | 'schedule' | 'manual' | 'form_submitted' | 'row' | 'date_field'

export interface EventTrigger {
  type: 'event'
  /** A `HubEventMap` key. Checked against the catalog at load (AUE-002 rule 10). */
  event: string
  filter?: TriggerFilter
}
export interface FormSubmittedTrigger {
  type: 'form_submitted'
  formId?: string
  filter?: TriggerFilter
}
export interface RowTrigger {
  type: 'row'
  /** `created`, or `changed` which fires only on user and API edits unless `includeAutomation`. */
  change: 'created' | 'changed'
  databaseId?: string
  property?: string
  includeAutomation?: boolean
  filter?: TriggerFilter
}
export interface ScheduleTrigger {
  type: 'schedule'
  schedule: Schedule
}
/**
 * Fires once per form response, a stated number of whole days before or after a date answer
 * (ADT-001). The zone is the form's own declared zone, read when the rule evaluates.
 */
export interface DateFieldTrigger {
  type: 'date_field'
  formId: string
  /** The key of the date answer inside a response's values. */
  field: string
  /** Whole days from the date, 0 to 365. Zero means the day itself. */
  offsetDays: number
  direction: 'before' | 'after'
  /** Hour of the day in the form's zone the fire is aimed at, 0 to 23. */
  hour: number
}
export interface ManualTrigger {
  type: 'manual'
}
export type Trigger =
  | EventTrigger
  | FormSubmittedTrigger
  | RowTrigger
  | ScheduleTrigger
  | ManualTrigger
  | DateFieldTrigger

/** A cheap pre-filter on the trigger itself: a deck, database, page tree or form id. */
export interface TriggerFilter {
  deckId?: number
  databaseId?: string
  pageTreeId?: string
  formId?: string
}

/** Daily, weekly or monthly at a local time, in the workspace time zone (AUE-002 rule 4). */
export interface Schedule {
  every: 'day' | 'week' | 'month'
  /** `HH:MM`, 24 hour, local to `timeZone`. */
  at: string
  /** 0 (Sunday) to 6, for `week`. */
  weekday?: number
  /** 1 to 31, for `month`. A short month fires on its last day. */
  dayOfMonth?: number
  /** An IANA zone such as `Africa/Cairo`. */
  timeZone: string
}

export interface RuleCondition {
  /** A dotted path on the trigger's object, such as `payload.grade` or `object.status`. */
  path: string
  operator: ConditionOperator
  value?: unknown
}

export interface RuleAction {
  /** A key of the closed list in `actions.ts`. */
  type: string
  params: Record<string, unknown>
  /** Keep going when this action fails (AUE-001 rule 3). Default: stop. */
  continueOnError?: boolean
}

export interface AutomationRule {
  id: string
  workspaceId: string
  ownerId: string
  name: string
  description: string
  enabled: boolean
  trigger: Trigger
  conditions: RuleCondition[]
  actions: RuleAction[]
  /** Why the rule is paused, when `enabled` is false for a system reason. */
  pausedReason?: PausedReason
  /** Owner opted out of automatic pausing after failures (AUE-005 rule 10). */
  autoPause?: boolean
  createdAt: number
  updatedAt: number
}

/** System reasons a rule is paused. A person disabling a rule has no reason recorded. */
export type PausedReason =
  'owner-left' | 'failures' | 'rate-limit' | 'object-rate-limit' | 'depth' | 'quota'

export type RuleDraft = Pick<
  AutomationRule,
  'name' | 'description' | 'trigger' | 'conditions' | 'actions'
> &
  Partial<Pick<AutomationRule, 'autoPause'>>

const TRIGGER_TYPES: readonly TriggerKind[] = [
  'event',
  'schedule',
  'manual',
  'form_submitted',
  'row',
  'date_field',
]

const chars = (s: string) => [...s].length

/**
 * Check a rule draft. Throws an `AutomationError` whose code names the first problem:
 * `rule_trigger` (zero or two triggers, or an unknown type), `rule_name`, `rule_conditions`,
 * `rule_actions`, `rule_any_of` (an "any of" group is refused with the reason, AUE-001
 * rule 2). Catalog checks (is the event real, does the path exist) are in `triggers.ts`
 * and `actions.ts`; `validateRuleFully` there runs all of them.
 */
/** Where a draft came from: a person, an import, or a starter template (EML-005 rule 2). */
export type RuleSource = 'person' | 'imported' | 'template'

export function validateRule(draft: unknown, options: { source?: RuleSource } = {}): RuleDraft {
  if (typeof draft !== 'object' || draft === null)
    throw new AutomationError('rule_shape', 'A rule is an object')
  const d = draft as Record<string, unknown>
  if (Array.isArray(d['triggers']) || (d['trigger'] === undefined && d['triggers'] !== undefined))
    throw new AutomationError(
      'rule_trigger',
      'A rule has exactly one trigger. Two triggers are two rules, because each has its own failure path.',
    )
  const trigger = d['trigger']
  if (typeof trigger !== 'object' || trigger === null)
    throw new AutomationError('rule_trigger', 'A rule needs a trigger')
  const type = (trigger as { type?: unknown }).type
  if (typeof type !== 'string' || !TRIGGER_TYPES.includes(type as TriggerKind))
    throw new AutomationError('rule_trigger', `Unknown trigger type: ${String(type)}`)

  // EML-005 rule 2: a rule that reads mail can only be made by the person. This runs before the
  // event catalog check so a template or an import that names mail is refused with the rule it
  // broke, not with "unknown event", and so the reason survives even if a mail event is ever
  // added to the catalog.
  const event = (trigger as { event?: unknown }).event
  if (typeof event === 'string' && namesMailEvent(event)) {
    const verdict = mailRule(options.source ?? 'person', true)
    if (!verdict.allowed) {
      throw new AutomationError(
        'rule_mail_needs_person',
        'Only you can make a rule that reads mail.',
      )
    }
  }

  const name = typeof d['name'] === 'string' ? d['name'].trim() : ''
  if (name === '' || chars(name) > AUTOMATION_LIMITS.nameChars)
    throw new AutomationError(
      'rule_name',
      `A rule needs a name of 1 to ${AUTOMATION_LIMITS.nameChars} characters`,
    )
  const description = typeof d['description'] === 'string' ? d['description'] : ''
  if (chars(description) > AUTOMATION_LIMITS.descriptionChars)
    throw new AutomationError(
      'rule_name',
      `A description is at most ${AUTOMATION_LIMITS.descriptionChars} characters`,
    )

  const conditions = d['conditions'] === undefined ? [] : d['conditions']
  if (!Array.isArray(conditions))
    throw new AutomationError('rule_conditions', 'Conditions are a list')
  if (conditions.length > AUTOMATION_LIMITS.conditions)
    throw new AutomationError(
      'rule_conditions',
      `A rule has at most ${AUTOMATION_LIMITS.conditions} conditions`,
    )
  const cleanConditions: RuleCondition[] = conditions.map((c, i) => {
    if (typeof c !== 'object' || c === null)
      throw new AutomationError('rule_conditions', `Condition ${i + 1} is not an object`)
    const rec = c as Record<string, unknown>
    if ('any' in rec || 'anyOf' in rec || 'or' in rec)
      throw new AutomationError(
        'rule_any_of',
        'Conditions are all-must-hold. An "any of" group is not offered yet: use two rules.',
      )
    if (typeof rec['path'] !== 'string' || rec['path'] === '')
      throw new AutomationError('rule_conditions', `Condition ${i + 1} needs a path`)
    if (!CONDITION_OPERATORS.includes(rec['operator'] as ConditionOperator))
      throw new AutomationError('rule_conditions', `Condition ${i + 1} has an unknown operator`)
    if (typeof rec['value'] === 'string' && chars(rec['value']) > AUTOMATION_LIMITS.valueChars)
      throw new AutomationError('rule_conditions', `Condition ${i + 1} value is too long`)
    return {
      path: rec['path'],
      operator: rec['operator'] as ConditionOperator,
      ...(rec['value'] === undefined ? {} : { value: rec['value'] }),
    }
  })

  const actions = d['actions']
  if (!Array.isArray(actions) || actions.length === 0)
    throw new AutomationError('rule_actions', 'A rule needs at least one action')
  if (actions.length > AUTOMATION_LIMITS.actions)
    throw new AutomationError(
      'rule_actions',
      `A rule has at most ${AUTOMATION_LIMITS.actions} actions`,
    )
  const cleanActions: RuleAction[] = actions.map((a, i) => {
    if (typeof a !== 'object' || a === null || typeof (a as { type?: unknown }).type !== 'string')
      throw new AutomationError('rule_actions', `Action ${i + 1} needs a type`)
    const rec = a as { type: string; params?: unknown; continueOnError?: unknown }
    const params = rec.params === undefined ? {} : rec.params
    if (typeof params !== 'object' || params === null || Array.isArray(params))
      throw new AutomationError('rule_actions', `Action ${i + 1} params are an object`)
    return {
      type: rec.type,
      params: params as Record<string, unknown>,
      ...(rec.continueOnError === true ? { continueOnError: true } : {}),
    }
  })

  return {
    name,
    description,
    trigger: trigger as Trigger,
    conditions: cleanConditions,
    actions: cleanActions,
    ...(typeof d['autoPause'] === 'boolean' ? { autoPause: d['autoPause'] } : {}),
  }
}

/** True when a rule would run: enabled, with no system pause. */
export function isRunnable(rule: Pick<AutomationRule, 'enabled' | 'pausedReason'>): boolean {
  return rule.enabled && rule.pausedReason === undefined
}

/**
 * Pause a rule whose owner left the workspace (AUE-001 rule 5): paused, not deleted, and
 * marked so the owner list shows it as needing an owner.
 */
export function pauseForOwnerLeft(rule: AutomationRule, now: number): AutomationRule {
  return { ...rule, enabled: false, pausedReason: 'owner-left', updatedAt: now }
}

/** Hand a rule to a new owner and clear the owner-left pause. Other pauses stay. */
export function reassignOwner(rule: AutomationRule, ownerId: string, now: number): AutomationRule {
  const stillPaused = rule.pausedReason !== undefined && rule.pausedReason !== 'owner-left'
  const { pausedReason: _was, ...rest } = rule
  return stillPaused
    ? { ...rule, ownerId, updatedAt: now }
    : { ...rest, ownerId, enabled: false, updatedAt: now }
}
