/**
 * Verifying a domain for a workspace (VRY-001 and VRY-002, spec 15.34).
 *
 * One DNS proof, stated exactly, checked on demand and on a schedule. What
 * verification unlocks is gated on the check, never on the claim.
 *
 * The rules this module holds:
 *
 * - The setup states the exact record: type, name and a value unique to the
 *   workspace (VRY-001 rule 1).
 * - The check runs on demand with the last check's time and result shown, and a
 *   pending state lists what the checker sees and the common mistakes in plain
 *   words (rules 2 and 3).
 * - The domain is stored canonically and look-alike input is normalized with the
 *   normalization shown, never silently reinterpreted (rule 4).
 * - One domain verifies for one workspace, and a domain verified elsewhere is
 *   refused with the conflict and the resolution path named (rule 5).
 * - Gated policies refuse to turn on while unverified, keep their setting but stop
 *   applying when verification lapses, and can always be turned off (VRY-002).
 */

export const DOMAIN_CHECK_SCHEDULE = 'every 24 hours, and on demand'

export const VERIFICATION_RECORD_TYPE = 'TXT'

export interface NormalizedDomain {
  domain: string
  normalizationShown: string | null
}

/** VRY-001 rule 4: canonical form, with the normalization shown rather than implied. */
export function normalizeDomain(input: string): NormalizedDomain {
  const trimmed = input.trim()
  let domain = trimmed
  let shown: string | null = null
  if (/^https?:\/\//i.test(domain)) {
    try {
      domain = new URL(domain).hostname
      shown = `Read as the host ${domain}, not as a web address.`
    } catch {
      shown = null
    }
  }
  if (domain.endsWith('.')) {
    domain = domain.replace(/\.+$/, '')
    shown = shown ? `${shown} Trailing dot removed.` : 'Trailing dot removed.'
  }
  const lower = domain.toLowerCase()
  if (lower !== domain) {
    domain = lower
    shown = shown ? `${shown} Lowercased.` : 'Lowercased.'
  }
  return { domain, normalizationShown: shown }
}

/**
 * The two claims a domain can carry. They are separate acts with separate lifetimes: one says this
 * workspace owns the domain, the other says a join is allowed for it. Two claims, two records, one
 * builder, so the shapes cannot drift into near-identical names that a person cannot tell apart in
 * a DNS panel.
 */
export type DomainClaim = 'workspace' | 'join'

export interface DnsProof {
  claim: DomainClaim
  type: string
  name: string
  value: string
  /**
   * Names this claim used to be published under. Still accepted, because a record someone already
   * published has to keep verifying; the surface says so rather than leaving them to guess.
   */
  previousNames: string[]
}

/** The one place a proof's name and value are built, for either claim. */
export function dnsProof(
  input:
    | { claim: 'workspace'; domain: string; workspaceId: string }
    | { claim: 'join'; domain: string; token: string },
): DnsProof {
  const { domain } = input
  if (input.claim === 'workspace') {
    return {
      claim: 'workspace',
      type: VERIFICATION_RECORD_TYPE,
      name: `_learning-hub-workspace.${domain}`,
      value: `workspace-verify=${input.workspaceId}`,
      previousNames: [`_learning-hub-verify.${domain}`],
    }
  }
  return {
    claim: 'join',
    type: VERIFICATION_RECORD_TYPE,
    name: `_learning-hub-join.${domain}`,
    value: `lh-verify=${input.token}`,
    previousNames: [`_learning-hub.${domain}`],
  }
}

/**
 * Every name a proof is accepted under, current first. A verifier that reads only the current name
 * tells a person who published the older record that their record is fine and that the domain is
 * unverified, in the same breath. So the lookup takes this list, not the one name.
 */
export function proofNames(proof: DnsProof): string[] {
  return [proof.name, ...proof.previousNames]
}

export interface PublishedRecord {
  name: string
  values: readonly string[]
}

/**
 * The check itself, against the records a resolver actually found. A record published under the
 * current name or under the name this claim used before both count: same claim, same value.
 */
export function checkProof(
  proof: DnsProof,
  published: readonly PublishedRecord[],
  checkedAt: string,
): CheckResult {
  const accepted = proofNames(proof)
  const match = published.find(
    (record) => accepted.includes(record.name) && record.values.includes(proof.value),
  )
  if (match) {
    return { state: 'verified', checkedAt, seen: `${match.name} = ${proof.value}`, mistakes: [] }
  }
  return checkDomain({
    expectedValue: proof.value,
    foundValues: published
      .filter((record) => accepted.includes(record.name))
      .flatMap((record) => record.values),
    checkedAt,
  })
}

/** VRY-001 rule 1: the exact record to add, with a value unique to this workspace. */
export function dnsRecord(
  workspaceId: string,
  domain: string,
): {
  type: string
  name: string
  value: string
} {
  const { type, name, value } = dnsProof({ claim: 'workspace', domain, workspaceId })
  return { type, name, value }
}

export interface CheckResult {
  state: 'verified' | 'pending' | 'failed'
  checkedAt: string
  seen: string
  mistakes: string[]
}

/** VRY-001 rules 2 and 3: the check result, and what to look at when it is not there yet. */
export function checkDomain(input: {
  expectedValue: string
  foundValues: readonly string[]
  checkedAt: string
}): CheckResult {
  if (input.foundValues.includes(input.expectedValue)) {
    return {
      state: 'verified',
      checkedAt: input.checkedAt,
      seen: input.expectedValue,
      mistakes: [],
    }
  }
  return {
    state: input.foundValues.length === 0 ? 'pending' : 'failed',
    checkedAt: input.checkedAt,
    seen:
      input.foundValues.length === 0
        ? 'no TXT record at that name yet'
        : input.foundValues.join(', '),
    mistakes: [
      'The record is not there yet. DNS can take minutes or hours to appear.',
      'The name may be one level off: the record goes on the name shown above, not on the bare domain.',
      'The value may be quoted wrong: paste it exactly as shown, without quotes.',
    ],
  }
}

/** VRY-001 rule 5: a domain that already verifies elsewhere is refused, with the path named. */
export function claimDomain(input: {
  domain: string
  verifiedByWorkspaceId: string | null
  thisWorkspaceId: string
}): { allowed: boolean; reason: string; resolution: string } {
  if (input.verifiedByWorkspaceId && input.verifiedByWorkspaceId !== input.thisWorkspaceId) {
    return {
      allowed: false,
      reason: `This domain is already verified for another workspace. A domain is an identity, not a sticker.`,
      resolution:
        'Ask the owner of that workspace to release it, or verify a different domain here.',
    }
  }
  return { allowed: true, reason: '', resolution: '' }
}

export const GATED_POLICIES = ['domain_restricted_joins', 'sso_domain_mapping'] as const
export type GatedPolicy = (typeof GATED_POLICIES)[number]

export interface PolicyState {
  policy: GatedPolicy
  enabled: boolean
  verified: boolean
}

/** VRY-002 rules 1 to 5: gated on the check, paused loudly when it lapses, never trapped on. */
export function policyStates(states: readonly PolicyState[]): {
  policy: GatedPolicy
  enabled: boolean
  applying: boolean
  label: string
}[] {
  return states.map((s) => {
    const applying = s.enabled && s.verified
    return {
      policy: s.policy,
      enabled: s.enabled,
      applying,
      label: !s.enabled ? 'off' : applying ? 'on' : 'paused until the domain is verified again',
    }
  })
}

/** VRY-002 rule 2: a gated switch refuses to turn on without a verified domain, and says why. */
export function turnOnPolicy(input: { policy: GatedPolicy; verified: boolean }): {
  allowed: boolean
  reason: string
} {
  if (!input.verified) {
    return {
      allowed: false,
      reason: `${input.policy.replace(/_/g, ' ')} needs a verified domain for this workspace first.`,
    }
  }
  return { allowed: true, reason: '' }
}

/** VRY-002 rule 5: turning a policy off is always allowed. */
export function turnOffPolicy(): { allowed: true } {
  return { allowed: true }
}

/** VRY-002 rule 3: verification never changes what a published site's custom hostname does. */
export const SITE_HOSTNAME_NOTE =
  'Verifying this domain for the workspace does not change a published site custom hostname. The two proofs answer different questions.'
