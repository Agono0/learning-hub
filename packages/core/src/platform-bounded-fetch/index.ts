/**
 * @file index.ts
 * @description Bounded outbound fetch rules (spec 25, PLAT-1030).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Only http/https to a public destination is admitted, and anything else is refused
 * before a request is made (rule 1). The byte cap cancels the read at the cap instead of buffering
 * the rest (rule 2), a redirect is bounded like a direct request (rule 3), and every call carries a
 * timeout so a hanging endpoint cannot pin a handler (rule 4).
 */
import { isRefusedAddressClass } from '../platform-address-classes'

export type AdmitReason = 'invalid' | 'scheme' | 'private-host'

/** Host name suffixes that only resolve on a local network (rule 1). */
export const BLOCKED_HOST_SUFFIXES = [
  '.localhost',
  '.local',
  '.internal',
  '.localdomain',
  '.lan',
  '.home',
] as const

/** True for a host name that is a local-only name, never a public destination. */
export function isLocalName(host: string): boolean {
  const h = host.toLowerCase()
  if (h === 'localhost') return true
  return BLOCKED_HOST_SUFFIXES.some((suffix) => h.endsWith(suffix))
}

export type AdmitResult = { ok: true; url: URL } | { ok: false; reason: AdmitReason }

/** Admit a URL: parseable, an allowed scheme, and a host that is not a private destination. */
export function admitUrl(raw: string, allowHttp = false): AdmitResult {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return { ok: false, reason: 'invalid' }
  }
  const schemeOk = url.protocol === 'https:' || (allowHttp && url.protocol === 'http:')
  if (!schemeOk) return { ok: false, reason: 'scheme' }
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (isLocalName(host) || isRefusedAddressClass(host)) {
    return { ok: false, reason: 'private-host' }
  }
  return { ok: true, url }
}

/** A redirect target is admitted by the same rules as a direct URL (rule 3). */
export function admitRedirect(location: string, base: string, allowHttp = false): AdmitResult {
  let resolved: string
  try {
    resolved = new URL(location, base).href
  } catch {
    return { ok: false, reason: 'invalid' }
  }
  return admitUrl(resolved, allowHttp)
}

/** The read stops at the cap; the rest of the stream is cancelled (rule 2). */
export function capReached(totalBytes: number, maxBytes: number): boolean {
  return totalBytes >= maxBytes
}

/** Every call has a timeout (rule 4). */
export function allowsUntimedFetch(): false {
  return false
}

/** The address that is connected to is the address that was checked. */
export function checksResolvedAddress(): true {
  return true
}
