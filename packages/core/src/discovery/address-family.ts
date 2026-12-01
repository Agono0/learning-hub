/**
 * Address families for discovery and sessions (spec 26, LSYN-063).
 *
 * An IPv6-only LAN is a normal network, and nothing in discovery or in a
 * session URL may assume IPv4. The responder reports the addresses it is
 * actually listening on, and the client builds one URL per address, so a
 * dual-stack pair can try both and an IPv6-only pair still connects.
 *
 * The bind-address policy (private LAN and IPv6 local ranges only, never a
 * tunnel) lives with the network-state rules; this module only reads families
 * and builds URLs from addresses the responder gave.
 */

export type AddressFamily = 'ipv4' | 'ipv6'

/**
 * The family of a literal address, or null when it is not one. A zone id
 * (`fe80::1%en0`) is accepted and kept, because a link-local address is only
 * usable with the interface that owns it.
 */
export function addressFamily(address: string): AddressFamily | null {
  const value = address.trim()
  if (value.length === 0) return null
  if (value.includes(':')) {
    if (value.split('%').length > 2) return null
    const host = value.split('%')[0]!
    return /^[0-9a-fA-F:.]+$/.test(host) ? 'ipv6' : null
  }
  const parts = value.split('.')
  if (parts.length !== 4) return null
  const ok = parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)
  return ok ? 'ipv4' : null
}

export interface SessionAddress {
  address: string
  family: AddressFamily
  /** A URL a client can dial as-is; IPv6 literals are bracketed (rule 3). */
  url: string
}

/**
 * Builds one session URL per address the responder reports, in the order given
 * unless a family is preferred. Unrecognised addresses are dropped rather than
 * guessed at.
 */
export function sessionAddresses(opts: {
  addresses: readonly string[]
  port: number
  prefer?: AddressFamily
  scheme?: string
}): SessionAddress[] {
  const scheme = opts.scheme ?? 'http'
  const seen = new Set<string>()
  const entries: SessionAddress[] = []
  for (const raw of opts.addresses) {
    const address = raw.trim()
    const family = addressFamily(address)
    if (!family || seen.has(address)) continue
    seen.add(address)
    const host = family === 'ipv6' ? `[${address}]` : address
    entries.push({ address, family, url: `${scheme}://${host}:${opts.port}/` })
  }
  if (!opts.prefer) return entries
  return [
    ...entries.filter((entry) => entry.family === opts.prefer),
    ...entries.filter((entry) => entry.family !== opts.prefer),
  ]
}
