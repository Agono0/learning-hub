/**
 * Tax exemption status (TXE-001 to TXE-003, spec 15.45).
 *
 * The organization that does not owe tax on its invoice: the claim, its states, and what
 * the invoice does about it. The billing provider computes tax; this module records the
 * claim and states the boundary.
 *
 * The rules this module holds:
 *
 * - A claim is kind, authority identifier and evidence reference, and only a verified claim
 *   changes what the invoice charges; while pending, invoices charge tax and say so
 *   (TXE-001 rules 1 to 3).
 * - A verified claim applies from the next invoice, never retroactively; past invoices move
 *   only through the correction path (rules 4 and 5).
 * - Four stated states with dates, plain reason classes on a rejection, expiry shown from
 *   the start with a reminder, and every change audited (TXE-002).
 * - A wrongly verified claim is revoked, forward-only, and past invoices are amended by
 *   documents rather than edits (TXE-003).
 */

export const EXEMPTION_KINDS = ['charity', 'government', 'education', 'reseller'] as const
export type ExemptionKind = (typeof EXEMPTION_KINDS)[number]

export const REJECTION_REASONS = [
  'evidence insufficient',
  'identifier invalid',
  'not applicable in this jurisdiction',
] as const

export type ExemptionState = 'claimed' | 'verified' | 'rejected' | 'expired' | 'revoked'

export interface ExemptionClaim {
  id: string
  workspaceId: string
  kind: ExemptionKind
  authorityId: string
  evidenceRef: string
  state: ExemptionState
  expiresAt: string | null
  filedAt: string
  verifiedAt: string | null
  reasonClass?: string
}

export type ClaimResult =
  { ok: true; claim: ExemptionClaim; screen: string } | { ok: false; reason: string }

/** TXE-001 rules 1 and 3: the claim, and the plain statement that pending means taxed. */
export function fileClaim(input: {
  workspaceId: string
  kind: string
  authorityId: string
  evidenceRef: string
  expiresAt: string | null
  filedAt: string
}): ClaimResult {
  if (!EXEMPTION_KINDS.includes(input.kind as ExemptionKind)) {
    return { ok: false, reason: `The exemption kind is one of ${EXEMPTION_KINDS.join(', ')}.` }
  }
  if (input.authorityId.trim() === '' || input.evidenceRef.trim() === '') {
    return {
      ok: false,
      reason: "A claim needs the authority's identifier and a reference to the evidence.",
    }
  }
  return {
    ok: true,
    claim: {
      id: `txe-${input.filedAt}`,
      workspaceId: input.workspaceId,
      kind: input.kind as ExemptionKind,
      authorityId: input.authorityId,
      evidenceRef: input.evidenceRef,
      state: 'claimed',
      expiresAt: input.expiresAt,
      filedAt: input.filedAt,
      verifiedAt: null,
    },
    screen:
      'Your claim is pending. This claim applies only after it is verified, and invoices charge tax as usual until then.',
  }
}

/** TXE-001 rules 2 and 4: verification is external, and it starts at the next invoice. */
export function verify(input: { claim: ExemptionClaim; verifiedAt: string }): {
  claim: ExemptionClaim
  appliesFrom: 'next invoice'
  line: string
} {
  return {
    claim: { ...input.claim, state: 'verified', verifiedAt: input.verifiedAt },
    appliesFrom: 'next invoice',
    line: `Verified on ${input.verifiedAt}. The exemption applies from the next invoice. Earlier invoices change only through the correction path.`,
  }
}

/** TXE-002 rule 2: a rejection names its reason class in plain words and leaves room for a new claim. */
export function reject(input: { claim: ExemptionClaim; reasonClass: string }): {
  claim: ExemptionClaim
  canFileAgain: true
} {
  const reasonClass = REJECTION_REASONS.includes(
    input.reasonClass as (typeof REJECTION_REASONS)[number],
  )
    ? input.reasonClass
    : 'evidence insufficient'
  return {
    claim: { ...input.claim, state: 'rejected', reasonClass },
    canFileAgain: true,
  }
}

/** TXE-002 rules 3 and 4: expiry is known from the start, reminded before, and applies forward. */
export function expiry(input: { claim: ExemptionClaim; now: string; remindDaysAhead: number }): {
  state: ExemptionState
  reminder: boolean
  line: string
} {
  if (input.claim.expiresAt === null) {
    return { state: input.claim.state, reminder: false, line: 'This exemption has no expiry date.' }
  }
  const daysLeft = Math.ceil(
    (Date.parse(input.claim.expiresAt) - Date.parse(input.now)) / 86_400_000,
  )
  if (daysLeft <= 0) {
    return {
      state: 'expired',
      reminder: false,
      line: `This exemption expired on ${input.claim.expiresAt}. Invoices after that date charge tax as usual.`,
    }
  }
  return {
    state: input.claim.state,
    reminder: daysLeft <= input.remindDaysAhead,
    line: `This exemption expires on ${input.claim.expiresAt}, in ${daysLeft} day${daysLeft === 1 ? '' : 's'}.`,
  }
}

/** TXE-002 rule 5 and TXE-003: audited changes, revocation forward-only, corrections as documents. */
export function revoke(input: { claim: ExemptionClaim; reason: string; at: string }): {
  claim: ExemptionClaim
  audit: { actor: string; state: string; reason: string; at: string }
  recalculatesPast: false
  line: string
} {
  return {
    claim: { ...input.claim, state: 'revoked', reasonClass: input.reason },
    audit: { actor: input.claim.workspaceId, state: 'revoked', reason: input.reason, at: input.at },
    recalculatesPast: false,
    line: `Revoked on ${input.at}. Future invoices charge tax as usual; past invoices change only through a correction document.`,
  }
}

/** TXE-001 rule 5 and TXE-003 rule 1: the invoice's tax line, and the correction cross-reference. */
export function invoiceTaxLine(input: { claim: ExemptionClaim | null; taxAmount: string }): {
  line: string
  namesExemption: boolean
} {
  if (input.claim && input.claim.state === 'verified') {
    return {
      line: `Tax: exempt under ${input.claim.kind} exemption ${input.claim.authorityId}.`,
      namesExemption: true,
    }
  }
  return { line: `Tax: ${input.taxAmount}`, namesExemption: false }
}

/** TXE-003 rules 2, 3 and 5: cross-references both ways, and the trail kept as a billing record. */
export function crossReference(input: { claimId: string; correctionIds: readonly string[] }): {
  fromClaim: readonly string[]
  fromCorrection: string
  keptUnder: 'billing retention'
} {
  return {
    fromClaim: input.correctionIds,
    fromCorrection: input.claimId,
    keptUnder: 'billing retention',
  }
}
