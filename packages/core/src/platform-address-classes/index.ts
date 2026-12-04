/**
 * @file index.ts
 * @description Private address class rules (spec 25, PLAT-1031).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. IPv4 addresses embedded or aliased inside IPv6 forms must be refused exactly like
 * their plain forms, and the check runs on the URL host and on every resolved DNS answer so DNS
 * cannot smuggle a private address past the URL check (rules 1-2). Public neighbours of each refused
 * form stay allowed, so the filter does not over-block (rule 3).
 *
 * The table in `apps/web/tests/bounded-fetch-address-classes.test.ts` is the reference, and this
 * module's test checks every row of that file against this function in both directions.
 */

/** IPv4 forms that are never a public destination. */
export function isPrivateIpv4(address: string): boolean {
  const parts = address.split('.')
  if (parts.length !== 4) return false
  const octets = parts.map((p) => Number(p))
  if (octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false
  const a = octets[0] as number
  const b = octets[1] as number
  const c = octets[2] as number
  if (a === 0 || a === 10 || a === 127) return true
  if (a === 169 && b === 254) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  if (a === 100 && b >= 64 && b <= 127) return true
  // IETF protocol assignments 192.0.0.0/24 and TEST-NET-1 192.0.2.0/24 are the only reserved
  // parts of 192.0.0.0/16, so 192.0.1.0/24 and the rest of the /16 stay public.
  if (a === 192 && b === 0 && c === 0) return true
  if (a === 192 && b === 0 && c === 2) return true
  if (a === 198 && (b === 18 || b === 19)) return true
  if (a === 198 && b === 51 && c === 100) return true
  if (a === 203 && b === 0 && c === 113) return true
  if (a >= 224) return true
  return false
}

/** Rewrite a trailing dotted quad as two hex groups so one parser handles both notations. */
function normalize(address: string): string {
  const lastColon = address.lastIndexOf(':')
  if (lastColon === -1) return address
  const tail = address.slice(lastColon + 1)
  if (!tail.includes('.')) return address
  const octets = tail.split('.').map((p) => Number(p))
  if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return address
  }
  const [o0, o1, o2, o3] = octets as [number, number, number, number]
  const high = ((o0 << 8) | o1).toString(16)
  const low = ((o2 << 8) | o3).toString(16)
  return `${address.slice(0, lastColon + 1)}${high}:${low}`
}

/** Split an IPv6 literal into its eight 16-bit groups, expanding `::`. */
function groups(address: string): number[] | null {
  const halves = address.split('::')
  if (halves.length > 2) return null
  const head = halves[0] ? halves[0].split(':') : []
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : []
  const missing = 8 - head.length - tail.length
  if (halves.length === 1 && head.length !== 8) return null
  if (halves.length === 2 && missing < 1) return null
  const filled = halves.length === 2 ? Array(missing).fill('0') : []
  const all = [...head, ...filled, ...tail]
  if (all.length !== 8) return null
  const parsed = all.map((g) => (/^[0-9a-f]{1,4}$/i.test(g) ? parseInt(g, 16) : Number.NaN))
  return parsed.some((n) => Number.isNaN(n)) ? null : parsed
}

/** The dotted IPv4 form of two 16-bit groups. */
function dotted(high: number, low: number): string {
  return [high >> 8, high & 0xff, low >> 8, low & 0xff].join('.')
}

/** True when an IPv6 literal is private, loopback, link-local, or wraps a private IPv4 address. */
export function isPrivateIpv6(address: string): boolean {
  const g = groups(normalize(address))
  // A literal we cannot parse is not one we can vouch for (rule 3, fail closed).
  if (!g) return true
  const g0 = g[0] as number
  const g1 = g[1] as number
  const g2 = g[2] as number
  const g3 = g[3] as number
  const g4 = g[4] as number
  const g5 = g[5] as number
  const g6 = g[6] as number
  const g7 = g[7] as number
  const zeroPrefix5 = g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0
  // IPv4-mapped (::ffff:a.b.c.d).
  if (zeroPrefix5 && g5 === 0xffff) return isPrivateIpv4(dotted(g6, g7))
  // IPv4-translated (::ffff:0:a.b.c.d).
  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0xffff && g5 === 0) {
    return isPrivateIpv4(dotted(g6, g7))
  }
  // IPv4-compatible (::a.b.c.d), the form ::7f00:1 and ::a9fe:a9fe are written in.
  if (zeroPrefix5 && g5 === 0) return isPrivateIpv4(dotted(g6, g7))
  // NAT64 well-known and local-use prefixes.
  if (g0 === 0x64 && g1 === 0xff9b && g2 === 0) return isPrivateIpv4(dotted(g6, g7))
  if (g0 === 0x64 && g1 === 0xff9b && g2 === 1) return true
  // 6to4 carries the IPv4 address in the second and third groups.
  if (g0 === 0x2002) return isPrivateIpv4(dotted(g1, g2))
  // Documentation (2001:db8::/32) and Teredo (2001::/32).
  if (g0 === 0x2001 && g1 === 0x0db8) return true
  if (g0 === 0x2001 && g1 === 0) return true
  // Site-local, unique-local, link-local and multicast.
  if (g0 === 0xfec0) return true
  if ((g0 & 0xfe00) === 0xfc00) return true
  if ((g0 & 0xffc0) === 0xfe80) return true
  if ((g0 & 0xff00) === 0xff00) return true
  // Unspecified (::) and loopback (::1).
  if (zeroPrefix5 && g5 === 0 && g6 === 0) return true
  if (zeroPrefix5 && g5 === 0 && g6 === 0 && g7 === 1) return true
  return false
}

/** The single predicate both layers call: URL host and every resolved DNS answer (rule 2). */
export function isRefusedAddressClass(address: string): boolean {
  const a = address
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
  if (!a) return true
  if (a.includes(':')) return isPrivateIpv6(a)
  return isPrivateIpv4(a)
}

/** The layers the check runs at (rule 2, acceptance 1). */
export const CHECK_LAYERS = ['url-host', 'dns-answer'] as const
