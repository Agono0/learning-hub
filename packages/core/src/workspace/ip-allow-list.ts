/**
 * An IP allow-list for a workspace (IPW-001 to IPW-003, spec 15.30).
 *
 * Restricting a workspace to stated networks: the list, the block, and the
 * emergency path when a member is locked out by their own travel.
 *
 * The rules this module holds:
 *
 * - The list holds stated networks in CIDR form with a label each (rule 1), so
 *   six months later the entry still says whose office it was.
 * - The check runs before any workspace handler reads or writes data, and a
 *   refused request gets the same shape of refusal everywhere (rule 2).
 * - The list gates workspace data only: signing in, the account's own settings
 *   and other workspaces stay reachable (rule 3).
 * - The client address is read from the trusted proxy header, never from a
 *   header a caller can set.
 */

export interface AllowListEntry {
  cidr: string
  label: string
}

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/

function ipv4ToInt(address: string): number | null {
  const match = IPV4.exec(address.trim())
  if (match === null) return null
  let value = 0
  for (let i = 1; i <= 4; i += 1) {
    const part = Number(match[i])
    if (!Number.isInteger(part) || part < 0 || part > 255) return null
    value = value * 256 + part
  }
  return value
}

/** Parse `a.b.c.d/n` into a base integer and a mask. */
export function parseCidr(cidr: string): { base: number; mask: number; prefix: number } | null {
  const [address, prefixText] = cidr.trim().split('/')
  if (address === undefined || prefixText === undefined) return null
  const prefix = Number(prefixText)
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return null
  const base = ipv4ToInt(address)
  if (base === null) return null
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0
  return { base: (base & mask) >>> 0, mask, prefix }
}

export function isValidCidr(cidr: string): boolean {
  return parseCidr(cidr) !== null
}

/** Does one address fall inside one CIDR? */
export function addressInCidr(address: string, cidr: string): boolean {
  const parsed = parseCidr(cidr)
  const value = ipv4ToInt(address)
  if (parsed === null || value === null) return false
  return (value & parsed.mask) >>> 0 === parsed.base
}

/** The refusal a screen can translate; `reason` stays the sentence the CLI and server print. */
export type AddEntryRefusalKey =
  | 'security.policy.refusal.ownerOnly'
  | 'security.ipAllowlist.refusal.invalidCidr'
  | 'security.ipAllowlist.refusal.labelRequired'
  | 'security.ipAllowlist.refusal.alreadyListed'

export type AddEntryDecision =
  | {
      ok: true
      entry: AllowListEntry
      audit: { action: 'workspace.ip_allow_list.changed'; cidr: string; label: string }
      /** Rule 3: the boundary, stated where it matters. */
      gatesWorkspaceDataOnly: true
    }
  | { ok: false; reason: string; reasonKey: AddEntryRefusalKey }

/** Add one network. Owner only, CIDR validated, label required (rule 1). */
export function decideAddEntry(input: {
  actorIsOwner: boolean
  actorId: string
  cidr: string
  label: string
  existing: readonly AllowListEntry[]
}): AddEntryDecision {
  if (!input.actorIsOwner)
    return {
      ok: false,
      reason: 'only the owner manages the allow-list',
      reasonKey: 'security.policy.refusal.ownerOnly',
    }
  const cidr = input.cidr.trim()
  if (!isValidCidr(cidr))
    return {
      ok: false,
      reason: 'a network is stated in CIDR form, such as 203.0.113.0/24',
      reasonKey: 'security.ipAllowlist.refusal.invalidCidr',
    }
  if (input.label.trim() === '')
    return {
      ok: false,
      reason: 'give the network a label so it still says whose it is later',
      reasonKey: 'security.ipAllowlist.refusal.labelRequired',
    }
  if (input.existing.some((entry) => entry.cidr === cidr)) {
    return {
      ok: false,
      reason: 'that network is already on the list',
      reasonKey: 'security.ipAllowlist.refusal.alreadyListed',
    }
  }
  return {
    ok: true,
    entry: { cidr, label: input.label.trim() },
    audit: { action: 'workspace.ip_allow_list.changed', cidr, label: input.label.trim() },
    gatesWorkspaceDataOnly: true,
  }
}

export type RequestDecision =
  | { allowed: true }
  | {
      allowed: false
      /** Rule 2: one refusal shape, no data-shaped hint. */
      reason: 'not-on-allow-list'
      refusalShape: 'err-001'
      leaksWhetherWorkspaceExists: false
    }

/**
 * Decide one request against the list. An empty list allows everything, because a
 * list nobody filled is not a policy. The address comes from the trusted proxy
 * header (`x-forwarded-for`'s first hop) and never from a header the caller sets.
 */
export function decideRequest(input: {
  clientAddress: string | null
  entries: readonly AllowListEntry[]
}): RequestDecision {
  if (input.entries.length === 0) return { allowed: true }
  const address = input.clientAddress
  if (address === null) {
    return {
      allowed: false,
      reason: 'not-on-allow-list',
      refusalShape: 'err-001',
      leaksWhetherWorkspaceExists: false,
    }
  }
  const allowed = input.entries.some((entry) => addressInCidr(address, entry.cidr))
  return allowed
    ? { allowed: true }
    : {
        allowed: false,
        reason: 'not-on-allow-list',
        refusalShape: 'err-001',
        leaksWhetherWorkspaceExists: false,
      }
}

/** Rule 3: what the list does not gate. */
export function allowListBoundary(): {
  gates: readonly string[]
  doesNotGate: readonly string[]
  screenSaysSo: true
} {
  return {
    gates: ['this workspace’s data'],
    doesNotGate: ['signing in', 'the account’s own settings', 'other workspaces'],
    screenSaysSo: true,
  }
}

/** IPW-003: locked out by travel, the everyday path out. */
export function travelLockoutPath(): {
  path: 'owner-adds-network-or-support'
  usesBreakGlass: false
  note: string
} {
  return {
    path: 'owner-adds-network-or-support',
    usesBreakGlass: false,
    note: 'Ask the owner to add the network you are on, or contact support. Break-glass is for a workspace locked out of itself.',
  }
}
