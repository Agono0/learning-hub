/**
 * The client for GET /api/automations/usage (AUE-009 rules 4 to 9). One response feeds the Overview
 * banner, the Rules list counts and the enable-cap line, so no panel makes a request per rule.
 */
export interface AutomationUsageView {
  /** Null only when the plan says in so many words that runs are not capped. */
  limit: number | null
  /** True when the plan's run limit could not be read: runs are held back, nothing is switched off. */
  unreadable: boolean
  used: number
  periodStart: string
  resetAt: string | null
  drops: { ruleId: string; runKey: string; code: 'over_cap' | 'limit_unreadable'; at: number }[]
  perRule: { ruleId: string; runs: number }[]
  enabled: { count: number; cap: number | null; unreadable: boolean }
}

export async function fetchAutomationUsage(workspaceId: string): Promise<AutomationUsageView> {
  const res = await fetch(`/api/automations/usage?workspaceId=${encodeURIComponent(workspaceId)}`)
  if (!res.ok) throw new Error(`usage ${res.status}`)
  return (await res.json()) as AutomationUsageView
}

/** Runs one rule has made this month, zero when it has not run. */
export function runsFor(usage: AutomationUsageView | null, ruleId: string): number | null {
  if (!usage) return null
  return usage.perRule.find((r) => r.ruleId === ruleId)?.runs ?? 0
}

/** The banner shows only when runs were actually held back: used at the cap, or an unreadable cap, and drops exist. */
export function quotaBanner(usage: AutomationUsageView | null): 'over' | 'unreadable' | null {
  if (!usage || usage.drops.length === 0) return null
  if (usage.unreadable) return 'unreadable'
  if (usage.limit !== null && usage.used >= usage.limit) return 'over'
  return null
}
