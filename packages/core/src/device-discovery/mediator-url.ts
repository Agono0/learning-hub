/**
 * Checks for a user-entered mediator address before this install calls it (spec 26).
 *
 * The address is the owner's own choice and LAN or loopback servers are the normal case, so those stay
 * allowed. What is refused: non-http(s) schemes, embedded credentials, query or fragment, dot segments, and
 * literal addresses that name link-local or cloud metadata services (169.254.0.0/16, fe80::/10, fd00::/8,
 * 100.100.100.200 and the well-known metadata host names), including IPv4-mapped IPv6 forms.
 * This inspects the literal host only. It does not resolve DNS, so a name that later resolves to a blocked
 * address is not caught here; redirects are refused by the caller for the same reason.
 */
export type MediatorUrlRefusal =
  'invalid_url' | 'scheme' | 'credentials' | 'query_or_fragment' | 'path' | 'blocked_host'

const BLOCKED_NAMES = new Set([
  'metadata',
  'metadata.google.internal',
  'metadata.goog',
  'instance-data',
  'instance-data.ec2.internal',
])

function mappedV4(host: string): string | null {
  const dotted = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(host)
  if (dotted) return dotted[1]!
  const hex = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(host)
  if (!hex) return null
  const hi = parseInt(hex[1]!, 16)
  const lo = parseInt(hex[2]!, 16)
  return `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`
}

export function isBlockedMediatorHost(rawHost: string): boolean {
  let host = rawHost.toLowerCase().replace(/^\[|\]$/g, '')
  host = host.replace(/\.$/, '')
  if (BLOCKED_NAMES.has(host)) return true
  const v4 = mappedV4(host) ?? (/^\d+\.\d+\.\d+\.\d+$/.test(host) ? host : null)
  if (v4) {
    const parts = v4.split('.').map(Number)
    if (parts[0] === 169 && parts[1] === 254) return true
    if (v4 === '100.100.100.200') return true
    return false
  }
  if (host.includes(':')) {
    if (/^fe[89ab][0-9a-f]:/.test(host)) return true
    if (/^fd[0-9a-f]{2}:/.test(host)) return true
  }
  return false
}

export function checkMediatorUrl(
  input: string,
): { ok: true; base: string } | { ok: false; reason: MediatorUrlRefusal } {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return { ok: false, reason: 'invalid_url' }
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return { ok: false, reason: 'scheme' }
  if (url.username || url.password) return { ok: false, reason: 'credentials' }
  if (url.search || url.hash) return { ok: false, reason: 'query_or_fragment' }
  // Test the raw text: URL parsing already collapses dot segments, which would hide them.
  if (/\/\.\.?(\/|$)|%2e|%2f|%5c|\\/i.test(input.trim().replace(/^[a-z]+:\/\/[^/]*/i, ''))) {
    return { ok: false, reason: 'path' }
  }
  if (isBlockedMediatorHost(url.hostname)) return { ok: false, reason: 'blocked_host' }
  return { ok: true, base: `${url.origin}${url.pathname.replace(/\/+$/, '')}` }
}
