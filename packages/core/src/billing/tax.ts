/**
 * Billing and tax details (spec 15.16 BCT-002), classified before they are stored.
 *
 * A tax identifier and a billing address identify a person's money and their tax identity, so they
 * are `vault` class: they are sealed with the private vault key and never written to a table as
 * text. This module is the part that does not need the key — the shape, the per-country formats,
 * the masking, and the payload that goes into the vault item.
 *
 * Nothing here invents a value. A country we do not validate is accepted as given and marked
 * unvalidated, because refusing it would be pretending we checked; an empty set is accepted and
 * means the invoice states that nothing was supplied.
 */

/** Where these fields are allowed to live. A table with plaintext columns is not an option. */
export const TAX_DETAILS_CLASSIFICATION = 'vault' as const

/** Marker inside the sealed payload, so the screen finds its own item among the vault's items. */
export const TAX_ITEM_KIND = 'billing-tax' as const

export interface TaxAddress {
  line1: string
  line2?: string
  city: string
  region?: string
  postalCode: string
  country: string
}

export interface TaxDetails {
  country: string
  taxId: string
  legalName: string
  address: TaxAddress
}

interface CountryRule {
  label: string
  /** The shape a refusal names, in the words a person can act on. */
  shape: string
  pattern: RegExp
  postal?: RegExp
  postalShape?: string
}

/**
 * The formats we check. A country absent from this map is not refused: it is accepted as given and
 * the invoice marks it unvalidated (rule 6).
 */
export const TAX_ID_RULES: Record<string, CountryRule> = {
  EG: {
    label: 'Egyptian tax registration',
    shape: '9 digits',
    pattern: /^\d{9}$/,
    postal: /^\d{5}$/,
    postalShape: '5 digits',
  },
  US: {
    label: 'EIN',
    shape: '12-3456789',
    pattern: /^\d{2}-\d{7}$/,
    postal: /^\d{5}(-\d{4})?$/,
    postalShape: '12345 or 12345-6789',
  },
  GB: {
    label: 'VAT number',
    shape: 'GB followed by 9 digits',
    pattern: /^GB\d{9}$/,
    postal: /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/i,
    postalShape: 'SW1A 1AA',
  },
  DE: {
    label: 'USt-IdNr',
    shape: 'DE followed by 9 digits',
    pattern: /^DE\d{9}$/,
    postal: /^\d{5}$/,
    postalShape: '5 digits',
  },
  FR: {
    label: 'TVA number',
    shape: 'FR, two characters, then 9 digits',
    pattern: /^FR[A-Z0-9]{2}\d{9}$/,
    postal: /^\d{5}$/,
    postalShape: '5 digits',
  },
  AE: {
    label: 'TRN',
    shape: '15 digits',
    pattern: /^\d{15}$/,
    postal: /^\d{4,6}$/,
    postalShape: '4 to 6 digits',
  },
  SA: {
    label: 'VAT number',
    shape: '15 digits starting with 3',
    pattern: /^3\d{14}$/,
    postal: /^\d{5}$/,
    postalShape: '5 digits',
  },
  NL: {
    label: 'BTW number',
    shape: 'NL followed by 9 digits and B and 2 digits',
    pattern: /^NL\d{9}B\d{2}$/,
    postal: /^\d{4}\s?[A-Z]{2}$/i,
    postalShape: '1234 AB',
  },
}

export type TaxField =
  'country' | 'taxId' | 'legalName' | 'line1' | 'city' | 'postalCode' | 'addressCountry'

export interface TaxIssue {
  field: TaxField
  /** What the value should have looked like. A refusal names this, never just "invalid". */
  expected: string
}

export type TaxCheck =
  { ok: true; details: TaxDetails | null; validated: boolean } | { ok: false; issue: TaxIssue }

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

/**
 * Check a submitted set of fields. `fallbackLegalName` is the workspace name: rule 5 says the legal
 * name defaults to it and stays editable, so an empty legal name is filled rather than refused.
 */
export function validateTaxDetails(
  input: Partial<TaxDetails> & { address?: Partial<TaxAddress> },
  opts: { fallbackLegalName?: string } = {},
): TaxCheck {
  const country = text(input.country).toUpperCase()
  const taxId = text(input.taxId)
  const legalName = text(input.legalName) || text(opts.fallbackLegalName)
  const address: Partial<TaxAddress> = input.address ?? {}
  const line1 = text(address.line1)
  const city = text(address.city)
  const postalCode = text(address.postalCode)
  const addressCountry = text(address.country).toUpperCase() || country

  const supplied = [country, taxId, text(input.legalName), line1, city, postalCode].some(
    (value) => value !== '',
  )
  // Rule 1: the fields are optional as a set. Nothing supplied is a valid answer, and the invoice
  // says so rather than showing blanks that look like a rendering fault.
  if (!supplied) return { ok: true, details: null, validated: true }

  if (country === '' || !/^[A-Z]{2}$/.test(country)) {
    return { ok: false, issue: { field: 'country', expected: 'a two-letter country code' } }
  }

  const rule = TAX_ID_RULES[country]

  if (taxId !== '' && rule && !rule.pattern.test(taxId)) {
    return {
      ok: false,
      issue: { field: 'taxId', expected: `${rule.label}: ${rule.shape}` },
    }
  }

  if (line1 === '') {
    return { ok: false, issue: { field: 'line1', expected: 'the street address' } }
  }
  if (city === '') {
    return { ok: false, issue: { field: 'city', expected: 'the city' } }
  }
  if (postalCode === '') {
    return { ok: false, issue: { field: 'postalCode', expected: 'the postal code' } }
  }
  // Rule 4: a structured address, so a country change cannot leave a postcode in another shape.
  if (rule?.postal && !rule.postal.test(postalCode)) {
    return {
      ok: false,
      issue: {
        field: 'postalCode',
        expected: `${rule.postalShape ?? 'the postal code for ' + country}`,
      },
    }
  }
  if (addressCountry !== country) {
    return {
      ok: false,
      issue: {
        field: 'addressCountry',
        expected: `the address country to match the tax country (${country})`,
      },
    }
  }

  const details: TaxDetails = {
    country,
    taxId,
    legalName,
    address: {
      line1,
      ...(text(address.line2) ? { line2: text(address.line2) } : {}),
      city,
      ...(text(address.region) ? { region: text(address.region) } : {}),
      postalCode,
      country: addressCountry,
    },
  }
  // Rule 6: a country we do not validate is accepted as given and marked, not refused.
  return { ok: true, details, validated: rule !== undefined }
}

/** Last four characters visible, the rest replaced. A tax id is not shown in full on a list row. */
export function maskTaxId(taxId: string): string {
  const clean = taxId.trim()
  if (clean.length <= 4) return clean
  return `${'•'.repeat(Math.min(clean.length - 4, 8))}${clean.slice(-4)}`
}

/** The sealed body written into the vault item. Nothing here is stored anywhere else. */
export function toVaultPayload(details: TaxDetails): string {
  return JSON.stringify({ kind: TAX_ITEM_KIND, v: 1, details })
}

/** Read a vault item's body back into tax details, or null when it is some other item. */
export function fromVaultPayload(body: string): TaxDetails | null {
  try {
    const parsed = JSON.parse(body) as { kind?: string; details?: TaxDetails }
    if (parsed.kind !== TAX_ITEM_KIND || !parsed.details) return null
    const checked = validateTaxDetails(parsed.details)
    return checked.ok ? checked.details : null
  } catch {
    return null
  }
}

/** One line for the invoice: what was supplied, and whether its format was checked. */
export function taxInvoiceLine(details: TaxDetails | null): {
  supplied: boolean
  validated: boolean
  label: string
} {
  if (!details) return { supplied: false, validated: false, label: 'No tax details supplied' }
  const rule = TAX_ID_RULES[details.country]
  return {
    supplied: true,
    validated: rule !== undefined,
    label: rule
      ? `${rule.label} ${maskTaxId(details.taxId)} (checked)`
      : `${details.country} ${maskTaxId(details.taxId)} (not checked)`,
  }
}
