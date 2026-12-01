import { describe, expect, it } from 'vitest'
import {
  BUYER_REFERENCE_MAX_LENGTH,
  REFERENCE_PRINT_POSITION,
  changeNotes,
  clearReference,
  referenceOnInvoice,
  sameOnBothCopies,
  saveReference,
  validateReference,
} from '../src/billing/buyer-reference'

describe("a buyer's own reference on invoices (PON-001 to PON-003)", () => {
  it('accepts a short reference and refuses one over the bound', () => {
    expect(validateReference({ value: 'PO-2026-0042' }).ok).toBe(true)
    const long = validateReference({ value: 'x'.repeat(BUYER_REFERENCE_MAX_LENGTH + 1) })
    expect(long.ok).toBe(false)
    if (long.ok) throw new Error('expected a refusal')
    expect(long.reason).toContain('at most 40 characters')
    expect(validateReference({ value: 'PO\n123' }).ok).toBe(false)
  })

  it('validates length and characters only, never content', () => {
    expect(validateReference({ value: 'مشروع-ال Nile/2026 #7' }).ok).toBe(true)
  })

  it('shows where the reference prints and audits the change', () => {
    const saved = saveReference({
      actorRole: 'billing',
      actorId: 'b1',
      previous: null,
      next: 'PO-2026-0042',
      at: '2026-06-01T00:00:00Z',
    })
    expect(saved.ok).toBe(true)
    if (!saved.ok) throw new Error('expected a save')
    expect(saved.preview).toContain('PO-2026-0042')
    expect(saved.preview).toContain(REFERENCE_PRINT_POSITION)
    expect(saved.audit.action).toBe('billing.buyer_reference.changed')
    expect(saved.audit.from).toBeNull()
  })

  it('refuses a member who is neither owner nor billing contact', () => {
    const refused = saveReference({
      actorRole: 'member',
      actorId: 'm1',
      previous: null,
      next: 'PO-1',
      at: '2026-06-01T00:00:00Z',
    })
    expect(refused.ok).toBe(false)
  })

  it('keeps each invoice on the value that was set when it was issued', () => {
    const changes = [
      { value: 'PO-OLD', setAt: '2026-05-01T00:00:00Z' },
      { value: 'PO-NEW', setAt: '2026-06-10T00:00:00Z' },
    ]
    expect(referenceOnInvoice({ issuedAt: '2026-06-01T00:00:00Z', changes })).toBe('PO-OLD')
    expect(referenceOnInvoice({ issuedAt: '2026-06-20T00:00:00Z', changes })).toBe('PO-NEW')
    expect(referenceOnInvoice({ issuedAt: '2026-04-01T00:00:00Z', changes })).toBeNull()
  })

  it('states the future-only rule and the correction path', () => {
    const notes = changeNotes()
    expect(notes.futureOnly).toContain('keep the reference they printed')
    expect(notes.pastPath).toContain('never edits the invoice')
    const cleared = clearReference({ actorId: 'b1', at: '2026-06-11T00:00:00Z' })
    expect(cleared.audit.to).toBeNull()
    expect(cleared.line).toContain('Future invoices print without it')
  })

  it('requires the mail and the download to agree', () => {
    expect(sameOnBothCopies({ mail: 'PO-1', download: 'PO-1' }).identical).toBe(true)
    expect(sameOnBothCopies({ mail: 'PO-1', download: null }).identical).toBe(false)
    expect(sameOnBothCopies({ mail: 'PO-1', download: null }).line).toContain('exists nowhere')
  })
})
