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
 * The organisation that does not owe the tax on the invoice: recording an
 * exemption, proving it, and what the invoice does about it. The billing provider
 * computes tax; the app records the exemption status and passes it through.
 *
 * The rules this module holds:
 *
 * - The claim is the exemption kind, the issuing authority's identifier and the
 *   evidence reference the owner supplies; the screen says the claim applies only
 *   after verification (rule 1). A self-declared exemption is a wish, not a
 *   status.
 * - Verification is the provider's or a stated manual path, and the app stores
 *   the outcome, never the reasoning (rule 2): the app is the record, not the tax
 *   authority.
 * - While a claim is pending, invoices charge tax as usual and say so (rule 3).
 * - A verified claim applies from the next invoice, never retroactively (rule 4);
 *   past invoices change only through the correction path.
 * - The invoice's tax line names the exemption when one applies (rule 5).
 */

export const EXEMPTION_STATES = ['none', 'pending', 'verified', 'rejected'] as const
export type ExemptionState = (typeof EXEMPTION_STATES)[number]

export interface ExemptionClaim {
  kind: string
  authorityId: string
  evidenceRef: string
}

export type ClaimDecision =
  | {
      ok: true
      state: 'pending'
      claim: ExemptionClaim
      /** Rule 1 and 3: pending changes nothing about what invoices charge. */
      appliesNow: false
      invoicesContinueToChargeTax: true
      screenSaysAppliesAfterVerification: true
      audit: { action: 'billing.exemption.claimed'; actorId: string }
    }
  | { ok: false; reason: string }

/** File a claim. Owner only, with evidence; it starts pending, never verified. */
export function fileExemptionClaim(input: {
  actorIsOwner: boolean
  actorId: string
  claim: ExemptionClaim
}): ClaimDecision {
  if (!input.actorIsOwner)
    return { ok: false, reason: 'only the owner files a tax-exemption claim' }
  if (input.claim.kind.trim() === '') return { ok: false, reason: 'state the exemption kind' }
  if (input.claim.authorityId.trim() === '')
    return { ok: false, reason: "state the issuing authority's identifier" }
  if (input.claim.evidenceRef.trim() === '') {
    return {
      ok: false,
      reason: 'attach the evidence reference; a claim without evidence cannot be verified',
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
    state: 'pending',
    claim: {
      kind: input.claim.kind.trim(),
      authorityId: input.claim.authorityId.trim(),
      evidenceRef: input.claim.evidenceRef.trim(),
    },
    appliesNow: false,
    invoicesContinueToChargeTax: true,
    screenSaysAppliesAfterVerification: true,
    audit: { action: 'billing.exemption.claimed', actorId: input.actorId },
  }
}

export type VerificationDecision =
  | {
      ok: true
      state: 'verified' | 'rejected'
      /** Rule 2: the outcome is stored, the reasoning is not. */
      storesReasoning: false
      /** Rule 4. */
      appliesFrom: 'next-invoice'
      appliesRetroactively: false
      audit: { action: 'billing.exemption.verified' | 'billing.exemption.rejected' }
    }
  | { ok: false; reason: string }

/** Record a verification outcome. Only a verified claim changes what is charged. */
export function recordVerification(input: {
  current: ExemptionState
  verified: boolean
  decidedBy: 'provider' | 'manual-review'
}): VerificationDecision {
  if (input.current !== 'pending') {
    return { ok: false, reason: 'only a pending claim can be verified or rejected' }
  }
  return {
    ok: true,
    state: input.verified ? 'verified' : 'rejected',
    storesReasoning: false,
    appliesFrom: 'next-invoice',
    appliesRetroactively: false,
    audit: { action: input.verified ? 'billing.exemption.verified' : 'billing.exemption.rejected' },
  }
}

/** Rule 5: the tax line names the exemption when one applies. */
export function exemptionTaxLine(input: { state: ExemptionState; kind?: string }): {
  namesExemption: boolean
  line: string
} {
  if (input.state !== 'verified') {
    return { namesExemption: false, line: '' }
  }
  const kind = input.kind?.trim() ?? ''
  return {
    namesExemption: true,
    line: kind === '' ? 'Tax exempt.' : `Tax exempt (${kind}).`,
  }
}
