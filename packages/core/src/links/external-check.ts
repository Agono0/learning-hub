/**
 * External link checks, the parts that are decisions rather than network calls (spec 05 KNW-510).
 * Pure: the job, the settings screen and a test all ask the same questions here.
 *
 * Rules, all from KNW-510:
 *   - only http and https are checked, and a private, loopback or link-local address is refused;
 *   - each unique address is checked at most once every 14 days;
 *   - a check is a HEAD with a 5 second timeout, then a GET capped at 1 MB if HEAD is refused;
 *   - the states are a closed list;
 *   - at most 5 checks a second per workspace and 1 a second per host;
 *   - a check sends no cookies and nothing identifying beyond a fixed product name.
 */

export const LINK_STATES = ['ok', 'redirect', 'not found', 'error', 'timeout', 'blocked'] as const

export type LinkState = (typeof LINK_STATES)[number]

/** The states that get a badge; an ok link says nothing in the text (KNW-511 rule 5). */
export const BADGE_STATES: readonly LinkState[] = ['redirect', 'not found', 'error']

export const RECHECK_DAYS = 14
export const HEAD_TIMEOUT_MS = 5_000
export const GET_BODY_CAP_BYTES = 1_000_000
export const RATE_PER_SECOND_WORKSPACE = 5
export const RATE_PER_SECOND_HOST = 1
export const PRODUCT_HEADER = 'learning-hub-link-check'

export type RefusalReason = 'scheme' | 'private' | 'loopback' | 'malformed'

export interface UrlDecision {
  allowed: boolean
  /** The normalized address when allowed. */
  url: string
  /** Why it was refused; null when allowed. */
  reason: RefusalReason | null
  /** The host to key the rate limit on. */
  host: string
}

const PRIVATE_V4 =
  /^(10\.|127\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|0\.|100\.(6[4-9]|[7-9]\d|1[0-2]\d)\.)/

/** `localhost`, a bare `.local` name, a private IPv4 range or a loopback/link-local IPv6 address. */
export function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '')
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local')) return true
  if (
    h === '::1' ||
    h === '::' ||
    h.startsWith('fe80:') ||
    h.startsWith('fc') ||
    h.startsWith('fd')
  )
    return true
  return PRIVATE_V4.test(h)
}

/**
 * Whether an address may be checked, and the address to check. The fragment is dropped because it
 * never reaches a server, the host is lowercased, and a default port is removed so two spellings of
 * one address count as one link.
 */
export function decideUrl(raw: string): UrlDecision {
  let parsed: URL
  try {
    parsed = new URL(raw.trim())
  } catch {
    return { allowed: false, url: raw, reason: 'malformed', host: '' }
  }
  const host = parsed.hostname.toLowerCase()
  const base = { url: '', host }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')
    return { ...base, allowed: false, reason: 'scheme' }
  if (isPrivateHost(host)) {
    // A bracketed IPv6 literal keeps its brackets in `hostname`, so compare without them.
    const bare = host.replace(/^\[|\]$/g, '')
    const loopback =
      bare === 'localhost' ||
      bare.endsWith('.localhost') ||
      bare.startsWith('127.') ||
      bare === '::1'
    return { ...base, allowed: false, reason: loopback ? 'loopback' : 'private' }
  }
  parsed.hash = ''
  const url = parsed.toString()
  return { allowed: true, url, reason: null, host }
}

const DAY_MS = 86_400_000

/** Rule 2: a unique address is checked at most once every 14 days. */
export function dueForCheck(lastCheckedAt: number | null, now: number): boolean {
  if (lastCheckedAt === null) return true
  if (lastCheckedAt > now) return true
  return now - lastCheckedAt >= RECHECK_DAYS * DAY_MS
}

/** Rule 3: HEAD first, then a capped GET only when HEAD was refused. */
export function nextRequest(
  headOutcome: 'ok' | 'refused' | 'none',
): { method: 'HEAD' | 'GET'; timeoutMs: number; bodyCapBytes: number | null } | null {
  if (headOutcome === 'none')
    return { method: 'HEAD', timeoutMs: HEAD_TIMEOUT_MS, bodyCapBytes: null }
  if (headOutcome === 'refused')
    return { method: 'GET', timeoutMs: HEAD_TIMEOUT_MS, bodyCapBytes: GET_BODY_CAP_BYTES }
  return null
}

export function isLinkState(value: string): value is LinkState {
  return (LINK_STATES as readonly string[]).includes(value)
}

/** Rule 5 plus KNW-511 rule 5: only the states a reader needs to know about carry a badge. */
export function showsBadge(state: LinkState): boolean {
  return BADGE_STATES.includes(state)
}

/** KNW-511 rule 6: a redirect that lands on another host is worth flagging. */
export function redirectCrossesHost(original: string, finalUrl: string): boolean {
  const a = decideUrl(original)
  const b = decideUrl(finalUrl)
  if (!a.host || !b.host) return false
  return a.host !== b.host
}

/** The catalog key for a state's badge text; the tooltip carries the date separately. */
export function linkStateLabelKey(state: LinkState): string {
  return `external.state.${state.replace(/ /g, '-')}`
}

/** Every label key this module can ask for, so a missing translation is a test failure. */
export function linkStateLabelKeys(): string[] {
  return [...LINK_STATES.map(linkStateLabelKey), 'external.checkedAt']
}

/** Punycode stays in the address; the display form is the decoded one (the RTL note). */
export function displayHost(raw: string): string {
  const decision = decideUrl(raw)
  if (!decision.host) return raw
  try {
    return new URL(decision.url || `https://${decision.host}`).hostname
  } catch {
    return decision.host
  }
}

export interface RateTicket {
  host: string
  at: number
}

/**
 * Rules 6 and 8 in one place: whether a check may start now given the checks already started in the
 * last second. It counts the workspace budget and the per-host budget, and nothing about the request
 * itself is identifying beyond the fixed product header.
 */
export function mayStartCheck(
  recent: readonly RateTicket[],
  host: string,
  now: number,
): { allowed: boolean; reason: 'workspace-rate' | 'host-rate' | null } {
  const lastSecond = recent.filter((t) => now - t.at < 1000)
  if (lastSecond.length >= RATE_PER_SECOND_WORKSPACE)
    return { allowed: false, reason: 'workspace-rate' }
  const onHost = lastSecond.filter((t) => t.host === host).length
  if (onHost >= RATE_PER_SECOND_HOST) return { allowed: false, reason: 'host-rate' }
  return { allowed: true, reason: null }
}

/** The headers a check is allowed to send: a fixed product name and nothing else. */
export function checkHeaders(): Record<string, string> {
  return { 'user-agent': PRODUCT_HEADER, accept: '*/*' }
}
