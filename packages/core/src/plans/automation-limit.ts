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
  | { allowed: false; count: number; cap: number; message: string; filter: 'enabled' }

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
