import { describe, expect, it } from 'vitest'
import {
  BILLING_RETENTION_PERIODS,
  archiveBoundary,
  changePeriod,
  dataRequestMinimum,
  deletionDecision,
  keepUntil,
  newJurisdiction,
  staleReviews,
  workspaceDeletion,
} from '../src/billing/record-retention'

describe('billing record retention (BRR-001 and BRR-002)', () => {
  it('sets a keep-until from the configured period at issue', () => {
    const kept = keepUntil({ issuedAt: '2026-06-01T10:00:00Z', jurisdiction: 'EG' })
    expect(kept.periodYears).toBe(5)
    expect(kept.keepUntil).toBe('2031-06-01')
    expect(BILLING_RETENTION_PERIODS.find((p) => p.jurisdiction === 'EG')?.sourceNote).toContain(
      'counsel',
    )
  })

  it('refuses to issue where no period is configured', () => {
    expect(() => keepUntil({ issuedAt: '2026-06-01T10:00:00Z', jurisdiction: 'ZZ' })).toThrow(
      /No billing retention period/,
    )
  })

  it('blocks deletion before the keep-until and allows a tombstone after it', () => {
    const record = { kind: 'invoice' as const, keepUntil: '2031-06-01' }
    const early = deletionDecision({ record, now: '2027-01-01T00:00:00Z' })
    expect(early.deletable).toBe(false)
    expect(early.selectedByRetentionEngine).toBe(false)
    expect(early.reason).toContain('No product action deletes it earlier')
    const late = deletionDecision({ record, now: '2031-07-01T00:00:00Z' })
    expect(late.deletable).toBe(true)
    expect(late.reason).toContain('tombstone')
  })

  it('keeps a voided invoice past its period as a record of the gap', () => {
    const voided = deletionDecision({
      record: { kind: 'invoice', keepUntil: '2026-01-01', voided: true },
      now: '2026-06-01T00:00:00Z',
    })
    expect(voided.reason).toContain('never erases it')
    expect(voided.reason).toContain('gap in the number sequence')
  })

  it('keeps records through a workspace deletion with content references stripped', () => {
    const deleted = workspaceDeletion({
      records: [
        { kind: 'invoice', keepUntil: '2031-06-01' },
        { kind: 'charge', keepUntil: '2031-06-01' },
      ],
    })
    expect(deleted.kept).toBe(2)
    expect(deleted.contentReferencesStripped).toBe(true)
    expect(deleted.line).toContain('outlives the workspace')
  })

  it('keeps the legal minimum after a data request and says so', () => {
    const minimum = dataRequestMinimum()
    expect(minimum.kept).toContain('invoice number')
    expect(minimum.kept).toContain('tax')
    expect(minimum.erased).toContain('content references')
    expect(minimum.line).toContain('legal minimum')
  })

  it('flags a stale period review with the jurisdiction named', () => {
    const stale = staleReviews({ now: '2026-12-01T00:00:00Z', intervalDays: 300 })
    expect(stale.map((row) => row.jurisdiction).sort()).toEqual(['EG', 'EU', 'UK'])
    expect(stale[0].daysSince).toBeGreaterThan(300)
    expect(staleReviews({ now: '2026-02-01T00:00:00Z', intervalDays: 300 })).toHaveLength(0)
  })

  it('audits a period change and applies it to new issues only', () => {
    const changed = changePeriod({
      jurisdiction: 'EG',
      oldYears: 5,
      newYears: 7,
      operator: 'ops-1',
      sourceNote: 'counsel update 2026',
      at: '2026-12-01T00:00:00Z',
    })
    expect(changed.appliesTo).toBe('new issues only')
    expect(changed.audit.from).toBe(5)
    expect(changed.audit.to).toBe(7)
    expect(changed.line).toContain('keep the keep-until they were issued with')
  })

  it('blocks paid plans in a jurisdiction with no configured period', () => {
    expect(newJurisdiction({ jurisdiction: 'EG' }).paidPlansAllowed).toBe(true)
    const blocked = newJurisdiction({ jurisdiction: 'BR' })
    expect(blocked.paidPlansAllowed).toBe(false)
    expect(blocked.line).toContain('paid plans stay blocked')
    expect(archiveBoundary().line).toContain('not billing records')
  })
})

/**
 * The one `keepUntil` (B4). `billing-retention.ts` used to hold a second one that took an explicit
 * period; these are the cases it covered, moved here so the surviving rule proves them itself, plus
 * the parity check that the two entry points agree about the same invoice.
 */
describe('one keepUntil: the explicit-period cases it now owns', () => {
  const period = { jurisdiction: 'EG', years: 5, sourceNote: 'tax code art. 1' }

  it('keeps a record inside its period, at the boundary and past it', () => {
    const decided = keepUntil({ issuedOn: '2026-06-01', period })
    expect(decided.ok).toBe(true)
    if (!decided.ok) return
    expect(decided.keepUntil).toBe('2031-06-01')
    expect(decided.period).toEqual(period)

    // The day before the keep-until is still inside the period; the day itself is the end of it.
    expect(
      deletionDecision({
        record: { kind: 'invoice', keepUntil: decided.keepUntil },
        now: '2031-05-31T00:00:00Z',
      }).deletable,
    ).toBe(false)
    expect(
      deletionDecision({
        record: { kind: 'invoice', keepUntil: decided.keepUntil },
        now: '2031-06-01T00:00:00Z',
      }).deletable,
    ).toBe(true)
  })

  it('refuses a period with no stated length, no source note or a date that is not a day', () => {
    expect(keepUntil({ issuedOn: '2026-06-01', period: { ...period, years: 0 } })).toEqual({
      ok: false,
      reason: 'the jurisdiction has no stated retention period',
    })
    expect(keepUntil({ issuedOn: '2026-06-01', period: { ...period, sourceNote: ' ' } })).toEqual({
      ok: false,
      reason: 'the retention period needs its source note',
    })
    expect(keepUntil({ issuedOn: '2026-06', period })).toEqual({
      ok: false,
      reason: 'the issue date must be a calendar day (YYYY-MM-DD)',
    })
  })

  it('answers the same date from the jurisdiction and from the period handed in', () => {
    const byJurisdiction = keepUntil({ issuedAt: '2026-06-01T10:00:00Z', jurisdiction: 'EG' })
    const byPeriod = keepUntil({ issuedOn: '2026-06-01', period })
    expect(byPeriod.ok && byPeriod.keepUntil).toBe(byJurisdiction.keepUntil)
    expect(byJurisdiction.periodYears).toBe(period.years)
  })
})
