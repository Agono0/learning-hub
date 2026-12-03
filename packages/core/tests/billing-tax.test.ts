/**
 * Billing and tax details (spec 15.16 BCT-002): the formats we check, the country we do not, the
 * masking, and the payload that goes into the vault instead of a table.
 */
import { describe, expect, it } from 'vitest'
import {
  TAX_DETAILS_CLASSIFICATION,
  fromVaultPayload,
  maskTaxId,
  taxInvoiceLine,
  toVaultPayload,
  validateTaxDetails,
} from '../src/billing/tax'

const full = {
  country: 'EG',
  taxId: '123456789',
  legalName: 'Nile Studio',
  address: {
    line1: '12 El Nil St',
    city: 'Cairo',
    postalCode: '11511',
    country: 'EG',
  },
}

describe('validateTaxDetails', () => {
  it('accepts a set that matches the country format and says it was checked', () => {
    const r = validateTaxDetails(full)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.validated).toBe(true)
    expect(r.details?.taxId).toBe('123456789')
  })

  it('accepts nothing supplied as a set, so the invoice can say so', () => {
    const r = validateTaxDetails({})
    expect(r).toEqual({ ok: true, details: null, validated: true })
  })

  it('refuses a malformed identifier and names the expected shape', () => {
    const r = validateTaxDetails({ ...full, taxId: '12-3456789' })
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.issue.field).toBe('taxId')
    expect(r.issue.expected).toBe('Egyptian tax registration: 9 digits')
  })

  it('accepts a country we do not validate and marks it unvalidated', () => {
    const r = validateTaxDetails({
      ...full,
      country: 'ZZ',
      address: { ...full.address, country: 'ZZ' },
    })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.validated).toBe(false)
  })

  it('refuses a postcode in another country shape after a country change', () => {
    const r = validateTaxDetails({
      ...full,
      country: 'DE',
      taxId: 'DE123456789',
      address: { ...full.address, country: 'DE', postalCode: 'SW1A 1AA' },
    })
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.issue.field).toBe('postalCode')
    expect(r.issue.expected).toBe('5 digits')
  })

  it('fills the legal name from the workspace name when it is left empty', () => {
    const r = validateTaxDetails({ ...full, legalName: '' }, { fallbackLegalName: 'Household' })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.details?.legalName).toBe('Household')
  })
})

describe('masking and the vault payload', () => {
  it('shows only the last four characters of an identifier', () => {
    expect(maskTaxId('123456789')).toBe('•••••6789')
    expect(maskTaxId('1234')).toBe('1234')
  })

  it('round-trips through the sealed payload and refuses another item kind', () => {
    const details = validateTaxDetails(full)
    expect(details.ok && details.details).toBeTruthy()
    if (!details.ok || !details.details) return
    expect(fromVaultPayload(toVaultPayload(details.details))).toEqual(details.details)
    expect(fromVaultPayload(JSON.stringify({ kind: 'note', details: full }))).toBeNull()
    expect(fromVaultPayload('not json')).toBeNull()
  })

  it('is classified as vault, not as a table', () => {
    expect(TAX_DETAILS_CLASSIFICATION).toBe('vault')
  })

  it('marks the invoice line checked or not, and says when nothing was supplied', () => {
    const checked = validateTaxDetails(full)
    if (!checked.ok || !checked.details) throw new Error('expected details')
    expect(taxInvoiceLine(checked.details)).toMatchObject({ supplied: true, validated: true })
    const unchecked = validateTaxDetails({
      ...full,
      country: 'ZZ',
      address: { ...full.address, country: 'ZZ' },
    })
    if (!unchecked.ok || !unchecked.details) throw new Error('expected details')
    expect(taxInvoiceLine(unchecked.details)).toMatchObject({ supplied: true, validated: false })
    expect(taxInvoiceLine(null)).toMatchObject({ supplied: false })
  })
})
