/**
 * Friction capture (F-10, plan-M19-M21 M21's last open item).
 *
 * During an active Max Focus session the DNR rules already block distraction
 * domains — but the ATTEMPT is the learning signal: it is exactly the leak the
 * web app records via its friction gate, now captured where it actually
 * happens (the browser). The decision function is pure and testable; the
 * service worker wires it to navigation events and reports fire-and-forget.
 *
 * Silent by contract: no popups, no counters — a navigation either produces
 * one friction event or nothing.
 */
import {
  decideFriction,
  type FrictionDecision,
} from '@learning-hub/core/platform-extension-friction/index'
import type { CaptureRequest } from './capture'

// The decision rule is held once, in core (spec 25, `platform-extension-friction`); the service
// worker wires it to navigation events and reports fire-and-forget.
export { decideFriction, type FrictionDecision }

export type RecordedFrictionDecision = FrictionDecision & {
  record: true
  payload: NonNullable<FrictionDecision['payload']>
}

/** POST /api/friction body for a recorded attempt (append-only, rule 8). */
export function buildFrictionReport(decision: RecordedFrictionDecision): CaptureRequest {
  return {
    path: '/api/friction',
    body: {
      trigger: decision.payload.trigger,
      proceeded: decision.payload.proceeded,
      delaySec: decision.payload.delaySec,
      reflection: `Extension blocked attempt: ${decision.payload.domain}`,
    },
  }
}
