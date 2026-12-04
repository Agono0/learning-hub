/**
 * Tax exemption status (TXE-001 to TXE-003, spec 15.45).
 *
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
import { message, type Message } from '../i18n/message'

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
  | { ok: false; reason: Message }

/** File a claim. Owner only, with evidence; it starts pending, never verified. */
export function fileExemptionClaim(input: {
  actorIsOwner: boolean
  actorId: string
  claim: ExemptionClaim
}): ClaimDecision {
  if (!input.actorIsOwner)
    return { ok: false, reason: message('billing.records.refusal.exemption-owner') }
  if (input.claim.kind.trim() === '')
    return { ok: false, reason: message('billing.records.refusal.exemption-kind') }
  if (input.claim.authorityId.trim() === '')
    return { ok: false, reason: message('billing.records.refusal.exemption-authority') }
  if (input.claim.evidenceRef.trim() === '') {
    return {
      ok: false,
      reason: message('billing.records.refusal.exemption-evidence'),
    }
  }
  return {
    ok: true,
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
  | { ok: false; reason: Message }

/** Record a verification outcome. Only a verified claim changes what is charged. */
export function recordVerification(input: {
  current: ExemptionState
  verified: boolean
  decidedBy: 'provider' | 'manual-review'
}): VerificationDecision {
  if (input.current !== 'pending') {
    return { ok: false, reason: message('billing.records.refusal.exemption-pending') }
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

/**
 * The cross-reference a correction and the claim it corrects each carry (TXE-003 rules 2, 3 and 5):
 * the claim lists the correction documents, each correction points back at the claim, and the pair
 * stays on the record as a billing document rather than being rewritten.
 */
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
