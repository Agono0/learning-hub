import { describe, expect, it } from 'vitest'
import {
  TAX_BASIS_NOTE,
  TAX_NOT_ASSESSED_NOTE,
  taxChangeEffect,
  taxLine,
} from '../src/billing/sales-tax'
import {
  entityForRegion,
  sellerBlock,
  sellerIdentityChangePath,
  type SellerIdentity,
} from '../src/billing/seller-identity'
import {
  exemptionTaxLine,
  fileExemptionClaim,
  recordVerification,
} from '../src/billing/tax-exemption'
import {
  CURRENCY_CHANGE_WINDOW_MONTHS,
  currencyChangeBoundaries,
  currencyWindowNote,
  decideCurrencyChange,
} from '../src/billing/currency-change'

describe('sales tax on invoices (TAX-001 to TAX-003)', () => {
  it('stores the provider’s three figures as returned, with the basis line', () => {
    const d = taxLine({ providerTax: { ratePercent: 14, baseMinor: 1900, amountMinor: 266 } })
    expect(d).toMatchObject({
      assessed: true,
      ratePercent: 14,
      baseMinor: 1900,
      amountMinor: 266,
      basisNote: TAX_BASIS_NOTE,
      source: 'provider',
      recomputedByUs: false,
      discountTreatment: 'as-provider-applied',
    })
  })

  it('says "not assessed" instead of showing a silent zero', () => {
    expect(taxLine({ providerTax: null })).toEqual({
      ok: true,
      assessed: false,
      basisNote: TAX_NOT_ASSESSED_NOTE,
      showsZero: false,
      owner: 'provider-address-check',
    })
    expect(TAX_NOT_ASSESSED_NOTE).toMatch(/not a zero rate/)
    expect(
      taxLine({ providerTax: { ratePercent: -1, baseMinor: 0, amountMinor: 0 } }).assessed,
    ).toBe(false)
  })

  it('never rewrites an issued invoice when the address or status changes', () => {
    expect(taxChangeEffect()).toEqual({
      rewritesIssuedInvoices: false,
      appliesFrom: 'next-issue',
      pastChangesPath: 'invoice-corrections',
    })
  })
})

describe('the seller identity (SEL-001 to SEL-003)', () => {
  const configured: SellerIdentity = {
    legalName: 'شركة التعلم ذات المسؤولية المحدودة',
    address: '12 Nile Street, Cairo, EG',
    registration: 'EG-123456789',
    contact: 'billing@learning-hub.example',
  }

  it('renders the configured block verbatim, non-Latin names included', () => {
    const d = sellerBlock({ configured })
    expect(d).toEqual({
      ok: true,
      block: configured,
      renderedVerbatim: true,
      normalized: false,
      separateFromBuyerBlock: true,
    })
    expect(d.ok && d.block.legalName).toBe(configured.legalName)
  })

  it('refuses generation when a required element is missing', () => {
    const d = sellerBlock({ configured: { ...configured, registration: ' ' } })
    expect(d.ok).toBe(false)
    expect(d.ok === false && d.missing).toEqual(['registration'])
    expect(sellerBlock({ configured: {} }).ok).toBe(false)
  })

  it('is configuration with one form, and picks the entity per region', () => {
    expect(sellerIdentityChangePath()).toMatchObject({
      editableInUi: true,
      surface: '/settings/billing',
      affectsIssuedInvoices: false,
      appliesTo: 'invoices issued from now on',
    })
    const eg = { ...configured, region: 'EG' }
    const uk = { ...configured, region: 'UK', legalName: 'Learning Hub Ltd' }
    expect(entityForRegion({ identities: [eg, uk], region: 'UK' })).toEqual({
      ok: true,
      identity: uk,
    })
    expect(entityForRegion({ identities: [eg], region: 'UK' }).ok).toBe(false)
  })
})

describe('tax exemption status (TXE-001 to TXE-003)', () => {
  const claim = { kind: 'charity', authorityId: 'EG-EX-991', evidenceRef: 'certificate-2026.pdf' }

  it('files a claim as pending, with invoices still charging tax', () => {
    const d = fileExemptionClaim({ actorIsOwner: true, actorId: 'u1', claim })
    expect(d).toMatchObject({
      ok: true,
      state: 'pending',
      appliesNow: false,
      invoicesContinueToChargeTax: true,
      screenSaysAppliesAfterVerification: true,
    })
    expect(fileExemptionClaim({ actorIsOwner: false, actorId: 'u2', claim }).ok).toBe(false)
    expect(
      fileExemptionClaim({
        actorIsOwner: true,
        actorId: 'u1',
        claim: { ...claim, evidenceRef: ' ' },
      }).ok,
    ).toBe(false)
  })

  it('verifies from pending only, forward, storing the outcome and not the reasoning', () => {
    const d = recordVerification({ current: 'pending', verified: true, decidedBy: 'provider' })
    expect(d).toMatchObject({
      ok: true,
      state: 'verified',
      storesReasoning: false,
      appliesFrom: 'next-invoice',
      appliesRetroactively: false,
    })
    expect(recordVerification({ current: 'none', verified: true, decidedBy: 'provider' }).ok).toBe(
      false,
    )
    expect(
      recordVerification({ current: 'verified', verified: true, decidedBy: 'provider' }).ok,
    ).toBe(false)
  })

  it('names the exemption on the tax line only when it is verified', () => {
    expect(exemptionTaxLine({ state: 'verified', kind: 'charity' })).toEqual({
      namesExemption: true,
      line: 'Tax exempt (charity).',
    })
    expect(exemptionTaxLine({ state: 'pending', kind: 'charity' })).toEqual({
      namesExemption: false,
      line: '',
    })
    expect(exemptionTaxLine({ state: 'rejected' }).namesExemption).toBe(false)
  })
})

describe('changing the billing currency (CUC-001 to CUC-003)', () => {
  const base = {
    actorIsOwner: true,
    currentCurrency: 'USD',
    nextCurrency: 'EUR',
    supportedCurrencies: ['USD', 'EUR'],
    priceInNewCurrencyMinor: 1750,
    today: '2026-06-01',
    lastChangeOn: null,
    nextRenewalOn: '2026-07-01',
  }

  it('changes the future only, at the next renewal, from the price book', () => {
    expect(decideCurrencyChange(base)).toEqual({
      ok: true,
      from: 'USD',
      to: 'EUR',
      effectiveOn: '2026-07-01',
      appliesToIssuedInvoices: false,
      priceSource: 'current-price-book',
      convertedFromOldCurrency: false,
      billingTimezoneUnchanged: true,
      nextChangeAllowedOn: '2027-06-01',
    })
  })

  it('refuses an unsupported currency, a missing price, a repeat and a non-owner', () => {
    expect(
      decideCurrencyChange({ ...base, nextCurrency: 'JPY', supportedCurrencies: ['USD', 'EUR'] })
        .ok,
    ).toBe(false)
    expect(decideCurrencyChange({ ...base, priceInNewCurrencyMinor: null }).ok).toBe(false)
    expect(decideCurrencyChange({ ...base, nextCurrency: 'USD' }).ok).toBe(false)
    expect(decideCurrencyChange({ ...base, actorIsOwner: false }).ok).toBe(false)
  })

  it('holds the window and states it', () => {
    const limited = decideCurrencyChange({ ...base, lastChangeOn: '2026-01-15' })
    expect(limited.ok).toBe(false)
    expect(limited.ok === false && limited.reason).toEqual({
      key: 'billing.records.refusal.currency-window',
      params: { months: 12, from: '2027-01-15' },
    })
    expect(CURRENCY_CHANGE_WINDOW_MONTHS).toBe(12)
    expect(currencyWindowNote({ lastChangeOn: null })).toEqual({
      key: 'billing.records.currency.window',
      params: { months: 12 },
    })
    expect(currencyWindowNote({ lastChangeOn: '2026-01-15' })).toEqual({
      key: 'billing.records.currency.window-next',
      params: { on: '2026-01-15', from: '2027-01-15' },
    })
    expect(currencyChangeBoundaries()).toEqual({
      changesIssuedInvoices: false,
      changesBillingTimezone: false,
      changesMidPeriod: false,
    })
  })
})
