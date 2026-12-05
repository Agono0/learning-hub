import { describe, expect, it } from 'vitest'
import {
  afterOwnerLeaves,
  canSeeTaxDetails,
  changeBillingContact,
  checkTaxId,
  invoiceDeliveryState,
  invoiceRecipients,
  legalName,
  noticeDelivery,
  ownerCanDownload,
  taxChangeAppliesTo,
  whoIsBilledLine,
  type BillingContacts,
} from '../src/billing/contacts'

const contacts: BillingContacts = {
  primary: { memberId: 'm1', email: 'ap@x.test', isMember: true, addressVerified: true },
  second: null,
}

describe('who is billed to (BCT-001)', () => {
  it('is changed by the owner only, and the change is audited with who made it', () => {
    const refused = changeBillingContact({
      actorRole: 'admin',
      actorId: 'a1',
      current: contacts,
      next: { ...contacts, primary: { ...contacts.primary, email: 'new@x.test' } },
    })
    expect(refused).toMatchObject({ ok: false, reason: 'not-owner' })

    const ok = changeBillingContact({
      actorRole: 'owner',
      actorId: 'o1',
      current: contacts,
      next: { ...contacts, primary: { ...contacts.primary, email: 'new@x.test' } },
    })
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.audit).toContain('o1')
    expect(ok.audit).toContain('new@x.test')
  })

  it('refuses an unverified address and a duplicate second contact', () => {
    expect(
      changeBillingContact({
        actorRole: 'owner',
        actorId: 'o1',
        current: contacts,
        next: { ...contacts, primary: { ...contacts.primary, addressVerified: false } },
      }),
    ).toMatchObject({ ok: false, reason: 'unverified-address' })
    expect(
      changeBillingContact({
        actorRole: 'owner',
        actorId: 'o1',
        current: contacts,
        next: { primary: contacts.primary, second: { ...contacts.primary } },
      }),
    ).toMatchObject({ ok: false, reason: 'duplicate' })
  })

  it('states who holds it in one line, and keeps it when the owner leaves', () => {
    expect(whoIsBilledLine(contacts)).toEqual({
      key: 'billing.records.buyer.one',
      params: { primary: 'ap@x.test' },
    })
    const after = afterOwnerLeaves(contacts)
    expect(after.contacts).toEqual(contacts)
    expect(after.noOwnerFlag).toBe(true)
  })

  it('pauses notices for an unverified contact with the reason shown', () => {
    expect(noticeDelivery({ ...contacts.primary, addressVerified: false })).toMatchObject({
      send: false,
    })
    expect(noticeDelivery(contacts.primary)).toEqual({ send: true, reason: null })
  })
})

describe('tax details are recorded, not invented (BCT-002)', () => {
  it('validates a known country and names the expected shape on failure', () => {
    expect(checkTaxId({ country: 'EG', taxId: '123456789' })).toMatchObject({
      ok: true,
      validated: true,
    })
    const bad = checkTaxId({ country: 'EG', taxId: '12345' })
    expect(bad).toMatchObject({ ok: false, reason: 'bad-format' })
    if (bad.ok) return
    expect(bad.message).toEqual({
      key: 'billing.records.refusal.tax-id-shape',
      params: { country: 'EG', shape: 'nine digits' },
    })
  })

  it('accepts an unvalidated country as given and marks it', () => {
    const r = checkTaxId({ country: 'ZZ', taxId: 'anything' })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.validated).toBe(false)
    expect(r.note).toEqual({ key: 'billing.records.tax-id.unchecked' })
  })

  it('applies a change to later invoices only', () => {
    expect(taxChangeAppliesTo({ changeAtMs: 100, invoiceIssuedAtMs: 100 })).toBe('applies')
    expect(taxChangeAppliesTo({ changeAtMs: 100, invoiceIssuedAtMs: 99 })).toBe('unchanged')
  })

  it('defaults the legal name to the workspace name', () => {
    expect(legalName({ country: null, taxId: null, legalName: null, address: null }, 'Acme')).toBe(
      'Acme',
    )
    expect(
      legalName(
        { country: null, taxId: null, legalName: ' Acme Holdings ', address: null },
        'Acme',
      ),
    ).toBe('Acme Holdings')
  })

  it('is visible to the owner and the billing contact only', () => {
    expect(canSeeTaxDetails('owner')).toBe(true)
    expect(canSeeTaxDetails('billing-contact')).toBe(true)
    expect(canSeeTaxDetails('member')).toBe(false)
  })
})

describe('delivery (BCT-003)', () => {
  it('goes to both contacts and nobody else, and the owner can always download', () => {
    const two: BillingContacts = {
      primary: contacts.primary,
      second: { memberId: null, email: 'acc@x.test', isMember: false, addressVerified: true },
    }
    expect(invoiceRecipients(two)).toEqual(['ap@x.test', 'acc@x.test'])
    expect(invoiceRecipients(contacts)).toEqual(['ap@x.test'])
    expect(ownerCanDownload()).toBe(true)
  })

  it('retries a failure and then flags it', () => {
    expect(invoiceDeliveryState(1)).toBe('delivered')
    expect(invoiceDeliveryState(2)).toBe('retrying')
    expect(invoiceDeliveryState(3)).toBe('flagged')
  })
})
