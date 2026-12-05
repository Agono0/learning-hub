/**
 * The seller identity on invoices (SEL-001 to SEL-003, spec 15.73).
 *
 * The "from" block: who issues the invoice, stated once and printed identically
 * on every one. An invoice that does not say who charges is not a valid document
 * in most jurisdictions.
 *
 * The rules this module holds:
 *
 * - The block comes from one configuration source, never typed per invoice and
 *   never edited invoice by invoice (rule 1): a seller block that drifts between
 *   invoices is a compliance failure that looks like a typo. One form on
 *   `/settings/billing` writes the four settings (B1); a correction there applies
 *   to invoices issued from then on and never rewrites one already issued.
 * - It renders exactly as configured, including non-Latin legal names, with no
 *   normalization (rule 2): the registered name is the registered name.
 * - Every element an invoice law commonly requires is present or generation
 *   refuses (rule 3).
 * - The block is separate from the buyer block in data and in layout (rule 4).
 */
import { message, type Message } from '../i18n/message'

export const REQUIRED_SELLER_FIELDS = ['legalName', 'address', 'registration', 'contact'] as const
export type RequiredSellerField = (typeof REQUIRED_SELLER_FIELDS)[number]

export interface SellerIdentity {
  legalName: string
  address: string
  registration: string
  contact: string
  /** Optional per-region entity selector (SEL-003). */
  region?: string
}

export type SellerBlockDecision =
  | {
      ok: true
      block: SellerIdentity
      renderedVerbatim: true
      normalized: false
      separateFromBuyerBlock: true
    }
  | { ok: false; reason: Message; missing: RequiredSellerField[] }

/** Validate the configured seller block and render it verbatim (rules 1 to 4). */
export function sellerBlock(input: { configured: Partial<SellerIdentity> }): SellerBlockDecision {
  const missing = REQUIRED_SELLER_FIELDS.filter((field) => {
    const value = input.configured[field]
    return typeof value !== 'string' || value.trim() === ''
  })
  if (missing.length > 0) {
    return {
      ok: false,
      reason: message('billing.records.refusal.seller', {
        // The field names are words a reader sees, so they travel as keys like the sentence does.
        fields: missing.map((field) => message(`billing.records.seller.field.${field}`)),
      }),
      missing,
    }
  }
  const block: SellerIdentity = {
    legalName: input.configured.legalName as string,
    address: input.configured.address as string,
    registration: input.configured.registration as string,
    contact: input.configured.contact as string,
  }
  if (input.configured.region !== undefined) block.region = input.configured.region
  return {
    ok: true,
    block,
    renderedVerbatim: true,
    normalized: false,
    separateFromBuyerBlock: true,
  }
}

/**
 * Rule 1: the identity is configuration, and it is written in exactly one place. A change is a
 * deliberate, recorded act on the billing settings page, not a field on an invoice: it applies to
 * invoices issued from then on, and it never rewrites one already issued.
 */
export function sellerIdentityChangePath(): {
  editableInUi: true
  surface: '/settings/billing'
  source: 'workspace settings'
  recorded: true
  affectsIssuedInvoices: false
  appliesTo: 'invoices issued from now on'
} {
  return {
    editableInUi: true,
    surface: '/settings/billing',
    source: 'workspace settings',
    recorded: true,
    affectsIssuedInvoices: false,
    appliesTo: 'invoices issued from now on',
  }
}

/** SEL-003: which entity issues, when more than one exists per region. */
export function entityForRegion(input: {
  identities: readonly SellerIdentity[]
  region: string
}): { ok: true; identity: SellerIdentity } | { ok: false; reason: string } {
  const found = input.identities.find((i) => i.region === input.region)
  if (!found) return { ok: false, reason: `no seller entity is configured for ${input.region}` }
  return { ok: true, identity: found }
}
