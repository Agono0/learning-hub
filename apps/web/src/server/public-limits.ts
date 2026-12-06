/**
 * Who is calling a public route, and how often (spec 04 PGS-294 rule 8).
 *
 * Two jobs, both about not trusting what a caller says about itself:
 *
 * - **The address.** A public route is reached directly or through a proxy, and only the proxy's
 *   word tells us which hop was the visitor. `X-Forwarded-For` is therefore honoured only when the
 *   install says a proxy is in front of it, in `LH_TRUSTED_PROXIES` (comma separated addresses or
 *   CIDR blocks, or `*` for any hop). Unset means the header is ignored entirely and every caller
 *   shares one `direct` bucket, which is the safe reading: a self-hosted install behind a proxy must
 *   set the variable to get per-visitor limits. The client is the rightmost entry the install does
 *   not trust, so a visitor cannot prepend a fake address to escape a limit.
 *
 * - **The counts.** In-memory sliding windows, one per server process, holding timestamps and never
 *   an address. A restart resets them, which is acceptable: these are speed bumps, not a ledger.
 *
 * Route handlers receive a Web `Request`, which does not carry the peer address, so a directly
 * reached install cannot tell visitors apart at all. That is why the `direct` bucket has its own,
 * stricter global cap instead of pretending to be per-visitor.
 */

/** The bucket every caller shares when the install cannot tell them apart. */
export const DIRECT_BUCKET = 'direct'

export const PUBLIC_LIMITS = {
  /** Reads of a published page, per address, per minute. */
  readsPerAddressPerMinute: 120,
  /** Site searches (each scans every published page), per address, per minute. */
  searchesPerAddressPerMinute: 20,
  /** Site searches, across the whole install, per minute, with no proxy configured. */
  directSearchesPerMinute: 60,
  /** Reports, per address, per hour. */
  reportsPerAddressPerHour: 10,
  /** Unauthenticated writes, across the whole install, per hour, when addresses are known. */
  unauthWritesGlobalPerHour: 300,
  /** Unauthenticated writes, across the whole install, per hour, with no proxy configured. */
  directUnauthWritesPerHour: 60,
  /** Reads, across the whole install, per minute, with no proxy configured. */
  directReadsPerMinute: 600,
  /** Channel manifest fetches (the join page names the host), per address, per minute. */
  manifestFetchesPerAddressPerMinute: 30,
  /** Channel manifest fetches, across the whole install, per minute, with addresses known. */
  manifestFetchesGlobalPerMinute: 240,
  /** Channel manifest fetches, across the whole install, per minute, with no proxy configured. */
  directManifestFetchesPerMinute: 120,
} as const

/** `*`, a parsed list of rules, or null when the install has no proxy in front of it. */
export type TrustedProxies = '*' | readonly ProxyRule[] | null

export interface ProxyRule {
  /** The network address, as text. IPv4 only; an IPv6 entry matches exactly. */
  address: string
  /** Prefix length for a CIDR entry, or 32 for a single address. */
  bits: number
  v6: boolean
}

/** Parse `LH_TRUSTED_PROXIES`: `*`, or comma separated addresses / CIDR blocks. */
export function trustedProxies(
  env: Record<string, string | undefined> = process.env,
): TrustedProxies {
  const raw = env.LH_TRUSTED_PROXIES?.trim()
  if (!raw) return null
  if (raw === '*') return '*'
  const rules: ProxyRule[] = []
  for (const part of raw.split(',')) {
    const entry = part.trim()
    if (entry.length === 0) continue
    const [address, bits] = entry.split('/')
    if (!address) continue
    const v6 = address.includes(':')
    const parsedBits = bits === undefined ? (v6 ? 128 : 32) : Number(bits)
    if (!Number.isInteger(parsedBits) || parsedBits < 0 || parsedBits > (v6 ? 128 : 32)) continue
    rules.push({ address: address.toLowerCase(), bits: parsedBits, v6 })
  }
  return rules.length > 0 ? rules : null
}

function ipv4ToInt(address: string): number | null {
  const parts = address.split('.')
  if (parts.length !== 4) return null
  let out = 0
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null
    const value = Number(part)
    if (value > 255) return null
    out = (out << 8) | value
  }
  return out >>> 0
}

/** True when the address falls inside one of the rules. */
export function isTrustedHop(address: string, trusted: TrustedProxies): boolean {
  if (trusted === null) return false
  if (trusted === '*') return true
  const plain = address.toLowerCase().replace(/^\[|\]$/g, '')
  const candidate = ipv4ToInt(plain)
  for (const rule of trusted) {
    if (rule.v6) {
      if (rule.bits === 128 && plain === rule.address) return true
      continue
    }
    const network = ipv4ToInt(rule.address)
    if (candidate === null || network === null) continue
    const mask = rule.bits === 0 ? 0 : (0xffffffff << (32 - rule.bits)) >>> 0
    if ((candidate & mask) === (network & mask)) return true
  }
  return false
}

/**
 * The visitor's address, or null when the install cannot tell. The header is read only when a proxy
 * is configured, and the answer is the rightmost hop the install does not trust — the last address
 * a trusted proxy appended, which a caller cannot forge by prepending entries of its own.
 */
export function clientAddress(
  req: Request,
  env: Record<string, string | undefined> = process.env,
): string | null {
  const trusted = trustedProxies(env)
  if (trusted === null) return null
  const chain = (req.headers.get('x-forwarded-for') ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
  if (chain.length === 0) return null
  for (let i = chain.length - 1; i >= 0; i -= 1) {
    const hop = chain[i]!
    if (!isTrustedHop(hop, trusted)) return hop
  }
  // Every hop was trusted: the leftmost is the furthest back we can see.
  return chain[0] ?? null
}

/** The key a limit counts under: the address, or the shared bucket when there is none. */
export function clientKey(address: string | null): string {
  return address ?? DIRECT_BUCKET
}

// ─── Sliding windows ────────────────────────────────────────────────────────

const windows = new Map<string, number[]>()

function recent(key: string, nowMs: number, spanMs: number): number[] {
  const kept = (windows.get(key) ?? []).filter((at) => nowMs - at < spanMs)
  if (kept.length === 0) windows.delete(key)
  else windows.set(key, kept)
  return kept
}

function allow(key: string, nowMs: number, spanMs: number, limit: number): boolean {
  const kept = recent(key, nowMs, spanMs)
  if (kept.length >= limit) return false
  kept.push(nowMs)
  windows.set(key, kept)
  return true
}

/** Count one read and say whether it may proceed. */
export function allowRead(key: string, nowMs: number): boolean {
  const perAddress = allow(`read|${key}`, nowMs, 60_000, PUBLIC_LIMITS.readsPerAddressPerMinute)
  if (!perAddress) return false
  if (key === DIRECT_BUCKET) {
    return allow('read|*', nowMs, 60_000, PUBLIC_LIMITS.directReadsPerMinute)
  }
  return true
}

/** Count one site search and say whether it may proceed; a search scans every published page. */
export function allowSearch(key: string, nowMs: number): boolean {
  const perAddress = allow(
    `search|${key}`,
    nowMs,
    60_000,
    PUBLIC_LIMITS.searchesPerAddressPerMinute,
  )
  if (!perAddress) return false
  if (key === DIRECT_BUCKET) {
    return allow('search|*', nowMs, 60_000, PUBLIC_LIMITS.directSearchesPerMinute)
  }
  return true
}

/**
 * Count one report attempt and say whether it may proceed. An attempt about an address that does
 * not exist counts too, so the endpoint cannot be used as a free oracle for guessing addresses.
 */
export function allowReport(key: string, nowMs: number): boolean {
  const perAddress = allow(
    `report|${key}`,
    nowMs,
    3_600_000,
    PUBLIC_LIMITS.reportsPerAddressPerHour,
  )
  if (!perAddress) return false
  const cap =
    key === DIRECT_BUCKET
      ? PUBLIC_LIMITS.directUnauthWritesPerHour
      : PUBLIC_LIMITS.unauthWritesGlobalPerHour
  return allow('report|*', nowMs, 3_600_000, cap)
}

/** Test seam: forget every window. */
export function resetPublicLimits(): void {
  windows.clear()
}

/**
 * Outbound manifest fetches: the join page asks the server to fetch a host the visitor names, so
 * this is the one route where a caller can spend our sockets on someone else's server. The bounds
 * are a speed bump, not a ledger: a caller can point a page at a slow host and hold a connection
 * for the transport's timeout, so the count per minute and the in-flight cap in
 * `share-channels/route.ts` are what keep one visitor from spending the install's whole budget.
 */
export function allowManifestFetch(key: string, nowMs: number): boolean {
  const perAddress = allow(
    `manifest|${key}`,
    nowMs,
    60_000,
    PUBLIC_LIMITS.manifestFetchesPerAddressPerMinute,
  )
  if (!perAddress) return false
  const cap =
    key === DIRECT_BUCKET
      ? PUBLIC_LIMITS.directManifestFetchesPerMinute
      : PUBLIC_LIMITS.manifestFetchesGlobalPerMinute
  return allow('manifest|*', nowMs, 60_000, cap)
}
