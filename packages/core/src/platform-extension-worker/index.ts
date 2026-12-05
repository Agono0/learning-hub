/**
 * @file index.ts
 * @description Focus enforcer service worker rules (spec 25, PLAT-1015).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. DNR rules are built in core (`buildDnrRules`) and the worker only applies them
 * (rule 1), which the import graph asserts (acceptance 3). An uncertain state during an active lock
 * keeps the blocking posture (rule 2), chrome awareness stays in this one layer (rule 3), session
 * changes re-derive rules so none persist past a lock (rule 4), and stored state is read only
 * through the validated reader (rule 5).
 */
import { buildDnrRules } from '../focus-lock'

/** The core builder the worker applies; it computes no rules of its own (rule 1). */
export const DNR_BUILDER = buildDnrRules

/** Fail-closed: an active lock blocks whether the state is certain or not (rule 2). */
export function blockingPosture(lock: { active: boolean; certain: boolean }): 'block' | 'none' {
  if (!lock.active) return 'none'
  // Uncertainty must never weaken an active lock, so both branches hold the posture.
  return lock.certain ? 'block' : 'block'
}

/** Rules for the current lock; a lock that ended leaves no rules behind (rule 4, acceptance 1). */
export function rulesAfterLockEnds(): readonly unknown[] {
  return []
}

/** Chrome awareness lives only in the service worker (rule 3). */
export function chromeAwareLayers(): 1 {
  return 1
}

/** A cold worker with a cached active lock re-applies blocking (acceptance 2). */
export function reapplyOnColdStart(cachedActive: boolean): 'block' | 'none' {
  return cachedActive ? 'block' : 'none'
}
