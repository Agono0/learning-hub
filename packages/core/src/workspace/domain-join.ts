/**
 * Domain join (INV-004, spec 15.14).
 *
 * An owner can let people with an address on a VERIFIED domain join without
 * an invite, in a stated default role. The safeguards:
 *
 * - the switch is OFF by default and states the role it will grant (rule 1);
 * - the domain is verified before the switch can turn on, by a DNS record or
 *   a file served from the domain, and the verification state shows its date
 *   and method (rule 2);
 * - a public email domain is never accepted, with the reason named
 *   (rule 3);
 * - joining is never silent: the person confirms and sees the role first
 *   (rule 4);
 * - a domain join counts and limits exactly like an invite (rule 5): the
 *   seat limit STOPS the join with a stated reason;
 * - turning the switch off stops new joins and leaves existing members in
 *   place (rule 6), and a domain that stops verifying pauses new joins
 *   while existing members stay (rule 8);
 * - every join is audited with the address and the rule that allowed it
 *   (rule 7).
 */

import { BUILTIN_ROLES, type BuiltinRole } from './capabilities'
import { turnOnPolicy } from '../admin/domains'

/**
 * Public email providers (rule 3). A domain anyone can register an address
 * on proves nothing about belonging, so it can never be a join domain.
 */
export const PUBLIC_EMAIL_DOMAINS: readonly string[] = [
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'yahoo.com',
  'icloud.com',
  'me.com',
  'proton.me',
  'protonmail.com',
  'aol.com',
  'mail.com',
  'gmx.com',
  'zoho.com',
  'yandex.com',
]

export const DOMAIN_VERIFICATION_METHODS = ['dns-txt', 'well-known-file'] as const
export type DomainVerificationMethod = (typeof DOMAIN_VERIFICATION_METHODS)[number]

export type DomainRegisterDecision =
  { ok: true; audit: { action: 'domain.registered' } } | { ok: false; reason: string }

/** Validate and screen a domain at registration (rule 3). */
export function decideDomainRegister(domain: string): DomainRegisterDecision {
  const normalized = domain.trim().toLowerCase()
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(normalized)) {
    return { ok: false, reason: `"${domain}" is not a domain name` }
  }
  if (PUBLIC_EMAIL_DOMAINS.includes(normalized)) {
    return {
      ok: false,
      reason: `${normalized} is a public email provider; anyone can hold an address there, so it proves nothing about belonging`,
    }
  }
  return { ok: true, audit: { action: 'domain.registered' } }
}

export type JoinSwitchDecision =
  | { ok: true; audit: { action: 'domain.join_enabled' | 'domain.join_disabled' } }
  | { ok: false; reason: string }

/**
 * Decide a join-switch flip (rules 1, 2 and 6). Enabling needs a verified
 * domain and a stated default role that is never owner; disabling always
 * works and the confirmation states that existing members stay.
 */
export function decideJoinSwitch(input: {
  enable: boolean
  verifiedAt: string | null
  defaultRole?: string
}): JoinSwitchDecision {
  if (!input.enable) {
    return { ok: true, audit: { action: 'domain.join_disabled' } }
  }
  // VRY-002 rule 2 and INV-004 rule 6 are the same gate: the domain module decides whether a
  // gated policy may switch on, and this surface keeps its own words for the refusal.
  const gate = turnOnPolicy({
    policy: 'domain_restricted_joins',
    verified: Boolean(input.verifiedAt),
  })
  if (!gate.allowed) {
    return {
      ok: false,
      reason: 'verify the domain before allowing joins; the switch cannot turn on unverified',
    }
  }
  if (!input.defaultRole) {
    return {
      ok: false,
      reason: 'choose the role domain joins will grant before turning the switch on',
    }
  }
  if (input.defaultRole === 'owner') {
    return {
      ok: false,
      reason: 'domain join can never grant owner; ownership moves by explicit transfer',
    }
  }
  if (!BUILTIN_ROLES.includes(input.defaultRole as BuiltinRole)) {
    return { ok: false, reason: `unknown role "${input.defaultRole}"` }
  }
  return { ok: true, audit: { action: 'domain.join_enabled' } }
}

export type DomainJoinDecision =
  | { ok: true; role: string; audit: { action: 'member.joined'; via: 'domain' } }
  | { ok: false; reason: string }

/**
 * Decide one domain join (rules 4, 5 and 8): the switch must be on, the
 * domain still verifying, the seat limit not reached, and the person must
 * have confirmed the role they will get.
 */
export function decideDomainJoin(input: {
  email: string
  domain: {
    domain: string
    joinEnabled: boolean
    verifiedAt: string | null
    verificationOk: boolean
    defaultRole: string
  }
  confirmedByJoiner: boolean
  seatsUsed: number
  seatLimit: number | null
  alreadyMember: boolean
}): DomainJoinDecision {
  const d = input.domain
  if (!d.joinEnabled) {
    return { ok: false, reason: `joining via ${d.domain} is not enabled for this workspace` }
  }
  if (!d.verifiedAt || !d.verificationOk) {
    return {
      ok: false,
      reason: `${d.domain} is not currently verified for this workspace; new joins are paused while the workspace re-verifies`,
    }
  }
  const emailDomain = input.email.split('@')[1]?.toLowerCase()
  if (emailDomain !== d.domain) {
    return { ok: false, reason: `this join rule is for addresses on ${d.domain}` }
  }
  if (input.alreadyMember) {
    return { ok: false, reason: 'you are already a member of this workspace' }
  }
  if (input.seatLimit !== null && input.seatsUsed >= input.seatLimit) {
    return {
      ok: false,
      reason: `the workspace is at its seat limit of ${input.seatLimit}; an owner must raise the limit before you can join`,
    }
  }
  if (!input.confirmedByJoiner) {
    return {
      ok: false,
      reason: 'confirm the join to accept the role this workspace will grant you',
    }
  }
  return { ok: true, role: d.defaultRole, audit: { action: 'member.joined', via: 'domain' } }
}
