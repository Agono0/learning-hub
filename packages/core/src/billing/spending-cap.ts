/**
 * A spending cap with alerts (SCP-001 to SCP-003, spec 15.51).
 *
 * The cap covers variable charges only, never the plan's renewal. Two fixed thresholds each warn once per
 * period, to the billing contact; at the ceiling the features that generate variable charges pause until
 * the period's end, and raising the cap lifts the pause at once. Pure; amounts are minor units in the
 * workspace billing currency.
 */

/** Fractions of the cap that warn, fixed by the product and not owner-tunable (SCP-002 rule 1). */
export const CAP_THRESHOLDS = [0.5, 0.9] as const

export interface SpendingCap {
  /** Null when no cap is set. */
  capMinor: number | null
  currency: string
}

export type CapChange =
  | {
      ok: true
      action: 'set' | 'raised' | 'lowered' | 'removed' | 'unchanged'
      auditEntry: boolean
    }
  | { ok: false; reason: string }

/** Setting, changing or removing the cap is owner-only and re-asks for sign-in (rule 5); every change is audited. */
export function decideCapChange(
  current: SpendingCap,
  next: { capMinor: number | null; currency: string },
  who: { actorIsOwner: boolean; reauthenticated: boolean },
): CapChange {
  if (!who.actorIsOwner) return { ok: false, reason: 'only the owner can change the spending cap' }
  if (!who.reauthenticated)
    return { ok: false, reason: 'sign in again to confirm a billing change' }
  if (next.capMinor !== null && !(Number.isInteger(next.capMinor) && next.capMinor > 0)) {
    return { ok: false, reason: 'the cap must be a positive amount' }
  }
  if (current.currency !== next.currency && current.capMinor !== null && next.capMinor !== null) {
    return {
      ok: false,
      reason:
        'the billing currency changed: confirm what the cap becomes in the new currency instead of carrying the number over',
    }
  }
  if (current.capMinor === next.capMinor)
    return { ok: true, action: 'unchanged', auditEntry: false }
  const action =
    next.capMinor === null
      ? 'removed'
      : current.capMinor === null
        ? 'set'
        : next.capMinor > current.capMinor
          ? 'raised'
          : 'lowered'
  return { ok: true, action, auditEntry: true }
}

export interface CapAlertState {
  /** Thresholds already told for this period, as fractions. */
  toldThisPeriod: readonly number[]
  ceilingTold: boolean
}

export interface CapAlerts {
  /** Thresholds newly crossed, to tell once each, to the billing contact only. */
  newThresholds: number[]
  /** Reaching the ceiling is its own message, distinct from the thresholds (SCP-003 rule 4). */
  ceilingNow: boolean
  audience: 'billing-contact'
}

export function capAlerts(cap: SpendingCap, spentMinor: number, state: CapAlertState): CapAlerts {
  if (cap.capMinor === null || spentMinor <= 0) {
    return { newThresholds: [], ceilingNow: false, audience: 'billing-contact' }
  }
  const ceiling = spentMinor >= cap.capMinor
  const crossed = CAP_THRESHOLDS.filter(
    (t) => spentMinor >= cap.capMinor! * t && !state.toldThisPeriod.includes(t),
  )
  // At the ceiling the ceiling message replaces a late threshold alert.
  return {
    newThresholds: ceiling ? [] : [...crossed],
    ceilingNow: ceiling && !state.ceilingTold,
    audience: 'billing-contact',
  }
}

export interface CapView {
  /** No cap prompt or bar for a workspace that can never incur variable charges (SCP-003 rule 5). */
  visible: boolean
  paused: boolean
  /** The pause ends with the period; raising the cap lifts it at once. */
  pausedUntil: string | null
}

export function capView(i: {
  cap: SpendingCap
  spentMinor: number
  periodEndsAt: string
  hasVariableCharges: boolean
}): CapView {
  if (!i.hasVariableCharges) return { visible: false, paused: false, pausedUntil: null }
  const paused = i.cap.capMinor !== null && i.spentMinor >= i.cap.capMinor
  return { visible: true, paused, pausedUntil: paused ? i.periodEndsAt : null }
}

/** Only features that generate variable charges pause; the plan, data and paid entitlements keep working. */
export function pausedByCap(
  feature: { generatesVariableCharges: boolean },
  view: CapView,
): boolean {
  return view.paused && feature.generatesVariableCharges
}
