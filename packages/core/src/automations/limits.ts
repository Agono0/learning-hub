/**
 * Loop and flood guards (AUE-004, spec 14.5).
 *
 * Automation writes can raise events that trigger more rules. Three stated guards stop a
 * loop before it costs anything: a chain depth cap, a per-rule runs-a-minute cap, and a
 * per-object runs-an-hour cap. Hitting one pauses the rule with a named reason.
 */
import type { PausedReason } from './model'

export const RUN_LIMITS = {
  /** A run caused by an automation write carries depth+1; beyond this it is refused. */
  maxDepth: 5,
  perRuleMinute: 60,
  perObjectHour: 10,
} as const

/** A sliding-window counter of event times, keyed by the caller. In memory by design. */
export class SlidingCounter {
  private readonly hits = new Map<string, number[]>()
  constructor(private readonly windowMs: number) {}

  /** Record a hit and return how many fall in the window, including this one. */
  hit(key: string, now: number): number {
    const kept = (this.hits.get(key) ?? []).filter((t) => t > now - this.windowMs)
    kept.push(now)
    this.hits.set(key, kept)
    return kept.length
  }

  /** Drop everything for a key (a rule was re-enabled by a person). */
  reset(key: string): void {
    this.hits.delete(key)
  }
}

export interface GuardVerdict {
  ok: boolean
  /** The pause reason to record when not ok. */
  reason?: PausedReason
}

/** Rate guard: one instance per process, keyed by rule id and by rule id plus object id. */
export class RunGuard {
  private readonly perRule = new SlidingCounter(60_000)
  private readonly perObject = new SlidingCounter(3_600_000)

  /** Admit or refuse one run. `objectKey` is the object the trigger concerns, when any. */
  admit(ruleId: string, objectKey: string | null, depth: number, now: number): GuardVerdict {
    if (depth > RUN_LIMITS.maxDepth) return { ok: false, reason: 'depth' }
    if (this.perRule.hit(ruleId, now) > RUN_LIMITS.perRuleMinute)
      return { ok: false, reason: 'rate-limit' }
    if (
      objectKey !== null &&
      this.perObject.hit(`${ruleId}|${objectKey}`, now) > RUN_LIMITS.perObjectHour
    )
      return { ok: false, reason: 'object-rate-limit' }
    return { ok: true }
  }

  reset(ruleId: string): void {
    this.perRule.reset(ruleId)
  }
}
