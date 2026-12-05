import { describe, expect, it } from 'vitest'
import {
  LEDGER_COLUMNS,
  LEDGER_FORBIDDEN_COLUMNS,
  LEDGER_PENDING_NOTE,
  LEDGER_STATEMENT,
  buildLedgerCsv,
  formatLedgerAmount,
  ledgerAccess,
  ledgerRows,
  minimizedNote,
  signedAmountMinor,
  type MoneyEvent,
} from '../src/billing/ledger-export'

const charge: MoneyEvent = {
  id: 'e1',
  kind: 'charge',
  at: '2026-05-01T00:00:00+02:00',
  amountMinor: 1234,
  currency: 'USD',
  providerId: 'pi_123',
  appReference: 'INV-2026-0001',
  note: 'Team plan, 5 seats',
  finalized: true,
}

const refund: MoneyEvent = {
  ...charge,
  id: 'e2',
  kind: 'refund',
  at: '2026-05-09T00:00:00+02:00',
  providerId: 're_456',
  note: 'Refund for sam@example.com',
}

const pending: MoneyEvent = { ...charge, id: 'e3', kind: 'fee', finalized: false }

describe('exporting the charges ledger (CEX-001 to CEX-003)', () => {
  it('exports finalized events and leaves pending ones out with a note', () => {
    const { rows, excluded } = ledgerRows([charge, refund, pending])
    expect(rows).toHaveLength(2)
    expect(excluded.count).toBe(1)
    expect(excluded.note).toBe(LEDGER_PENDING_NOTE)
    expect(excluded.note).toContain('never estimated')
  })

  it('carries both the provider id and our own reference on every row', () => {
    const { rows } = ledgerRows([charge])
    expect(rows[0]).toEqual([
      'charge',
      '2026-05-01T00:00:00+02:00',
      '12.34',
      'USD',
      'pi_123',
      'INV-2026-0001',
      'Team plan, 5 seats',
    ])
  })

  it('writes refunds and credits as negative amounts and keeps currency separate', () => {
    expect(signedAmountMinor('charge', 1234)).toBe(1234)
    expect(signedAmountMinor('refund', 1234)).toBe(-1234)
    expect(signedAmountMinor('credit', 500)).toBe(-500)
    expect(formatLedgerAmount('charge', 1234)).toBe('12.34')
    expect(formatLedgerAmount('refund', 1234)).toBe('-12.34')
    expect(formatLedgerAmount('charge', 5)).toBe('0.05')
  })

  it('refuses a time without an offset, because a charge at midnight keeps its day', () => {
    expect(() => ledgerRows([{ ...charge, at: '2026-05-01T00:00:00' }])).toThrow(/offset/)
  })

  it('writes the window, the generation time and the column notes into the file', () => {
    const file = buildLedgerCsv({
      events: [charge, pending],
      periodFrom: '2026-05-01',
      periodTo: '2026-05-31',
      generatedAt: '2026-06-01T09:00:00+02:00',
      timezone: 'Africa/Cairo',
    })
    expect(file.csv.startsWith('\uFEFF')).toBe(true)
    expect(file.csv).toContain('# charges ledger, period 2026-05-01 to 2026-05-31')
    expect(file.csv).toContain('# generated 2026-06-01T09:00:00+02:00 in Africa/Cairo')
    expect(file.csv).toContain(LEDGER_COLUMNS.join(', '))
    expect(file.csv).toContain('1 left out')
    expect(file.csv).toContain('kind,time,amount,currency,provider_id,app_reference,note')
    expect(file.window).toEqual({ from: '2026-05-01', to: '2026-05-31' })
  })

  it('has no balance column and no invented category', () => {
    for (const forbidden of LEDGER_FORBIDDEN_COLUMNS) {
      expect(LEDGER_COLUMNS as readonly string[]).not.toContain(forbidden)
    }
    expect(LEDGER_STATEMENT.limit).toContain('not an accounting system')
    expect(LEDGER_STATEMENT.limit).toContain('not a tax document')
  })

  it('keeps personal data out of the note column', () => {
    expect(minimizedNote('Refund for sam@example.com')).not.toContain('@')
    expect(minimizedNote('Call +20 100 555 0199 about the seat')).not.toMatch(/\d{5}/)
  })

  it('lets the billing roles export and refuses a member', () => {
    expect(ledgerAccess('owner').allowed).toBe(true)
    expect(ledgerAccess('billing').allowed).toBe(true)
    const member = ledgerAccess('member')
    expect(member.allowed).toBe(false)
    expect(member.reason).toEqual({ key: 'billing.records.refusal.ledger-role' })
  })
})
