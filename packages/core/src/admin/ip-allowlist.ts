/**
 * An IP allow-list for a workspace (IPW-001 to IPW-003, spec 15.30).
 *
 * Stated networks the workspace answers to, the refusal that meets everything else, and the
 * time-boxed exception for a member who is travelling.
 *
 * The rules this module holds:
 *
 * - Entries are CIDR plus a label, and the check runs before any workspace handler reads or
 *   writes, with one refusal shape everywhere (IPW-001 rules 1 and 2).
 * - The list gates workspace data only: signing in and other workspaces stay reachable
 *   (rule 3), the first entry must confirm the address the owner is on (rule 4), and the
 *   client address comes from the trusted proxy chain, never a client header (rule 6).
 * - The refusal page states the rule and the options and withholds the list and the
 *   member's own address, and every refusal is counted (IPW-002).
 * - An exception names member, scope, reason and end date, expires on its own, is told to
 *   the member, and only an owner can grant one (IPW-003).
 */

export interface AllowEntry {
  cidr: string
  label: string
  addedBy: string
  addedAt: string
}

export type CidrParse = { ok: true; base: number; bits: number } | { ok: false; reason: string }

function ipv4ToInt(ip: string): number | null {
  const parts = ip.trim().split('.')
  if (parts.length !== 4) return null
  let value = 0
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null
    const octet = Number(part)
    if (octet > 255) return null
    value = ((value << 8) | octet) >>> 0
  }
  return value >>> 0
}

/** IPW-001 rule 1: a network is CIDR form, and a malformed one is refused with its reason. */
export function parseCidr(cidr: string): CidrParse {
  const [address, bitsRaw] = cidr.trim().split('/')
  const bits = Number(bitsRaw)
  if (bitsRaw === undefined || !/^\d{1,2}$/.test(bitsRaw) || bits > 32) {
    return {
      ok: false,
      reason: `"${cidr}" needs a prefix length between 0 and 32, like 203.0.113.0/24.`,
    }
  }
  const base = ipv4ToInt(address)
  if (base === null) {
    return { ok: false, reason: `"${address}" is not an IPv4 address.` }
  }
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0
  return { ok: true, base: (base & mask) >>> 0, bits }
}

/** IPW-001 rule 6: the check reads the trusted chain's verified address. */
export function ipInCidr(ip: string, cidr: string): boolean {
  const parsed = parseCidr(cidr)
  const value = ipv4ToInt(ip)
  if (!parsed.ok || value === null) return false
  const mask = parsed.bits === 0 ? 0 : (0xffffffff << (32 - parsed.bits)) >>> 0
  return (value & mask) >>> 0 === parsed.base
}

/**
 * IPW-001 rule 6: the client address is the nearest trusted proxy's verified peer, taken
 * from the proxy chain the edge builds. A client-supplied header is never consulted.
 */
export function clientAddress(input: {
  trustedChain: readonly string[]
  clientSuppliedHeader?: string
}): { address: string; fromHeader: false } {
  const last = input.trustedChain[input.trustedChain.length - 1]
  return { address: last ?? 'unknown', fromHeader: false }
}

export interface IpException {
  memberId: string
  scope: string
  reason: string
  endsAt: string
  grantedBy: string
  grantedAt: string
}

/** IPW-001 rules 1 and 4: the first entry must include the address the owner is on. */
export function firstEntryConfirm(input: { currentAddress: string; cidr: string }): {
  requiresConfirm: true
  includesCurrent: boolean
  line: string
} {
  const includesCurrent = ipInCidr(input.currentAddress, input.cidr)
  return {
    requiresConfirm: true,
    includesCurrent,
    line: includesCurrent
      ? `Your current address ${input.currentAddress} is inside ${input.cidr}. Confirm to turn the list on.`
      : `Your current address ${input.currentAddress} is not inside ${input.cidr}. Adding only this network would lock you out. Add your own network too, then confirm.`,
  }
}

export type AllowDecision =
  | { allowed: true; via: 'listed-network' | 'exception'; label?: string }
  | { allowed: false; refusedAt: 'gate' }

/** IPW-001 rule 2 and IPW-003 rule 5: the gate decides before any handler, and exception traffic is its own kind. */
export function allowCheck(input: {
  clientIp: string
  memberId: string
  entries: readonly AllowEntry[]
  exceptions: readonly IpException[]
  now: string
}): AllowDecision {
  if (input.entries.length === 0) {
    return { allowed: true, via: 'listed-network' }
  }
  const listed = input.entries.find((entry) => ipInCidr(input.clientIp, entry.cidr))
  if (listed) {
    return { allowed: true, via: 'listed-network', label: listed.label }
  }
  const active = input.exceptions.find(
    (exception) =>
      exception.memberId === input.memberId &&
      (exception.scope === 'any-network' || ipInCidr(input.clientIp, exception.scope)) &&
      Date.parse(exception.endsAt) > Date.parse(input.now),
  )
  if (active) {
    return { allowed: true, via: 'exception' }
  }
  return { allowed: false, refusedAt: 'gate' }
}

/** IPW-002 rules 1, 2 and 4: what the page says, and what it withholds. */
export function refusalPage(input: { workspaceName: string; otherWorkspaces: readonly string[] }): {
  line: string
  options: readonly string[]
  withholds: readonly string[]
  ownerNamed: false
  otherWorkspaces: readonly string[]
} {
  return {
    line: `${input.workspaceName} is limited to certain networks, and the network you are on is not one of them.`,
    options: ['switch to a network this workspace allows', 'contact the workspace owner'],
    withholds: ['the list of allowed networks', 'your own address', 'which networks pass'],
    ownerNamed: false,
    otherWorkspaces: input.otherWorkspaces,
  }
}

/** IPW-002 rule 5: API traffic from outside gets the API's own error shape, never the page. */
export function apiRefusal(): { status: 403; body: { error: { code: string } }; humanPage: false } {
  return {
    status: 403,
    body: { error: { code: 'workspace_network_not_allowed' } },
    humanPage: false,
  }
}

/** IPW-002 rule 3: every refusal is counted, so a misconfigured entry shows up as a number. */
export function refusalCount(input: { refusals: readonly { at: string; workspaceId: string }[] }): {
  count: number
  line: string
} {
  return {
    count: input.refusals.length,
    line: `${input.refusals.length} request${input.refusals.length === 1 ? '' : 's'} refused in the last day.`,
  }
}

export type ExceptionGrant =
  | { ok: true; exception: IpException; memberNotice: string; audit: string }
  | { ok: false; reason: string }

/** IPW-003 rules 1, 2 and 4: owner-granted, scoped, time-boxed, and told to the member. */
export function grantException(input: {
  actorRole: string
  actorId: string
  memberId: string
  scope: string
  reason: string
  endsAt: string
  at: string
}): ExceptionGrant {
  if (input.actorRole !== 'owner') {
    return {
      ok: false,
      reason:
        'Only a workspace owner can grant a network exception. Support cannot: ask the owner, and name them in the reply.',
    }
  }
  if (input.reason.trim() === '') {
    return { ok: false, reason: 'A reason is required for a network exception.' }
  }
  if (input.scope !== 'any-network' && !parseCidr(input.scope).ok) {
    return { ok: false, reason: `"${input.scope}" is neither any-network nor a CIDR network.` }
  }
  if (Number.isNaN(Date.parse(input.endsAt))) {
    return {
      ok: false,
      reason: 'An exception needs an end date. There are no open-ended exceptions.',
    }
  }
  return {
    ok: true,
    exception: {
      memberId: input.memberId,
      scope: input.scope,
      reason: input.reason,
      endsAt: input.endsAt,
      grantedBy: input.actorId,
      grantedAt: input.at,
    },
    memberNotice: `A network exception for this workspace was granted until ${input.endsAt}. Reason: ${input.reason}.`,
    audit: 'workspace.allowlist.exception_granted',
  }
}

/** IPW-003 rule 2: active exceptions are shown with their remaining time, and lapse on their own. */
export function activeExceptions(input: {
  exceptions: readonly IpException[]
  now: string
}): readonly { memberId: string; scope: string; daysLeft: number; endsAt: string }[] {
  return input.exceptions
    .filter((exception) => Date.parse(exception.endsAt) > Date.parse(input.now))
    .map((exception) => ({
      memberId: exception.memberId,
      scope: exception.scope,
      endsAt: exception.endsAt,
      daysLeft: Math.ceil((Date.parse(exception.endsAt) - Date.parse(input.now)) / 86_400_000),
    }))
}
