/**
 * @file index.ts
 * @description Extension friction capture rules (spec 25, PLAT-1012).
 *
 * Pure, no I/O and no chrome globals (acceptance 3). The decision mirrors the DNR block semantics
 * through core's `isDomainAllowed` and `normalizeDomain`, so the extension records only what the
 * rules actually block (rule 2). It is silent by contract: one navigation produces at most one event
 * or nothing (rules 3-4), and the report rides the same capture transport (rule 5).
 */
import { isDomainAllowed, normalizeDomain } from '../focus-lock'

export interface StoredLockLike {
  active: boolean
  endsAt: string | null
  domains: string[]
}

export type FrictionReason =
  | 'not-in-session'
  | 'session-expired'
  | 'domain-not-blocked'
  | 'loopback-page'
  | 'subframe'
  | 'invalid-url'

export interface FrictionDecision {
  record: boolean
  payload?: {
    trigger: 'distraction'
    proceeded: false
    delaySec: number
    domain: string
  }
  reason?: FrictionReason
}

const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '::1']

/** One navigation yields at most one event, and only inside an active lock (rules 1-4). */
export function decideFriction(
  lock: StoredLockLike | null,
  pageUrl: string,
  now: number,
  frameId?: number,
): FrictionDecision {
  if (!lock || !lock.active) return { record: false, reason: 'not-in-session' }
  const endsAtMs = lock.endsAt ? new Date(lock.endsAt).getTime() : 0
  if (!endsAtMs || endsAtMs <= now) return { record: false, reason: 'session-expired' }
  // The DNR rules redirect main_frame loads only, so a sub-frame load is not a blocked attempt.
  if (frameId !== undefined && frameId !== 0) return { record: false, reason: 'subframe' }

  // A URL that does not parse is `invalid-url` before its scheme is judged, as the shipped worker does.
  let hostname = ''
  try {
    hostname = new URL(pageUrl).hostname
  } catch {
    return { record: false, reason: 'invalid-url' }
  }
  const scheme = pageUrl.split(':')[0]?.toLowerCase()
  if (scheme !== 'http' && scheme !== 'https') return { record: false, reason: 'loopback-page' }

  const norm = normalizeDomain(hostname)
  if (LOOPBACK_HOSTS.includes(norm) || norm.endsWith('.localhost')) {
    return { record: false, reason: 'loopback-page' }
  }

  if (!isDomainAllowed(hostname, lock.domains)) {
    // The extension blocks at once (no gate run), so the web app's delay is honestly zero.
    return {
      record: true,
      payload: { trigger: 'distraction', proceeded: false, delaySec: 0, domain: norm },
    }
  }
  return { record: false, reason: 'domain-not-blocked' }
}

/** Silent by contract: no popups, no counters (rule 3). */
export function showsPopup(): false {
  return false
}
