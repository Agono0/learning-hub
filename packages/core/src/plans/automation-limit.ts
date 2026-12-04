/**
 * The automation count limit (ACL-001 and ACL-002, spec 15.105).
 *
 * The plan caps live automations. Only enabled rules count, the refusal lands at the enable moment (never at
 * create), the count is workspace-wide, and a downgrade over the count keeps running rules running while
 * refusing new enables. The cap is passed in; this module does not define it. Pure.
 */

export interface AutomationRule {
  id: string
  enabled: boolean
}

/** The live count: enabled rules only, computed from the rules themselves so it is never stale (ACL-002). */
export function enabledCount(rules: readonly AutomationRule[]): number {
  return rules.filter((r) => r.enabled).length
}

export type EnableDecision =
  | { allowed: true; countAfter: number }
  | {
      allowed: false
      /** `automation_limit`: the plan's count cap. The storage guard in `createRule` is `rule_limit`. */
      code: 'automation_limit'
      count: number
      cap: number
      message: string
      filter: 'enabled'
    }

/**
 * Whether a rule may be switched on. Creating or saving a rule is never gated, so there is no create
 * function. A cap of null means unlimited.
 */
export function decideEnable(
  rules: readonly AutomationRule[],
  ruleId: string,
  cap: number | null,
): EnableDecision {
  const target = rules.find((r) => r.id === ruleId)
  const count = enabledCount(rules)
  if (target?.enabled || cap === null || count < cap) {
    return { allowed: true, countAfter: target?.enabled ? count : count + 1 }
  }
  return {
    allowed: false,
    code: 'automation_limit',
    count,
    cap,
    filter: 'enabled',
    message: `${count} of ${cap} automations are on. Turn one off to switch this one on.`,
  }
}

export interface DowngradeView {
  overBy: number
  /** Existing enabled rules keep running (read-only-not-deleted is the house rule). */
  keepRunning: true
  enablingRefused: boolean
  /** The number the downgrade screen names: how many to turn off to get back under. */
  disableToFit: number
}

export function downgradeOver(rules: readonly AutomationRule[], newCap: number): DowngradeView {
  const over = Math.max(0, enabledCount(rules) - newCap)
  return {
    overBy: over,
    keepRunning: true,
    enablingRefused: enabledCount(rules) >= newCap,
    disableToFit: over,
  }
}

/** The limit-table key the enable cap reads. One table, never a second one (ENT-001). */
export const AUTOMATIONS_ENABLED_LIMIT_KEY = 'automations_enabled'

/**
 * The cap as the entitlement set gave it. `cap: null` is only the plan saying in so many words that
 * rules are not capped (Infinity in a resolved set). A key that is missing, not a number or negative
 * is `unreadable`, and enabling is refused: a cap that cannot be read is never silently unlimited
 * (the same rule the run quota keeps, AUE-009).
 */
export type EnableCap = { unreadable: false; cap: number | null } | { unreadable: true }

export function enableCapFromLimit(raw: number | undefined): EnableCap {
  if (raw === Infinity) return { unreadable: false, cap: null }
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) return { unreadable: true }
  return { unreadable: false, cap: raw }
}

export type PlanEnableDecision =
  EnableDecision | { allowed: false; code: 'limit_unreadable'; message: string; filter: 'enabled' }

/**
 * {@link decideEnable} for a cap read from the plan. Switching a rule off, or re-saving one that is
 * already on, is never refused, even when the cap cannot be read: the refusal is for turning more on.
 */
export function decideEnableForPlan(
  rules: readonly AutomationRule[],
  ruleId: string,
  read: EnableCap,
): PlanEnableDecision {
  if (read.unreadable) {
    const target = rules.find((r) => r.id === ruleId)
    if (target?.enabled) return { allowed: true, countAfter: enabledCount(rules) }
    return {
      allowed: false,
      code: 'limit_unreadable',
      filter: 'enabled',
      message:
        'The plan limit for automations could not be read, so this rule was not switched on.',
    }
  }
  return decideEnable(rules, ruleId, read.cap)
}
