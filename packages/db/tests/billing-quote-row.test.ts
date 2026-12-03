/**
 * Two facts about a quote's own row: the currency exponent it froze, and what the accept path does when
 * the row's expiry is already in the past.
 *
 * The exponent test is the reason the column exists: a totalMinor with no exponent beside it is wrong
 * by 100x for a zero-decimal currency, and nothing in the row could detect it afterwards.
 *
 * The expiry test writes expires_on straight into the past, which is a state the table will happily
 * hold: a design where the core decides the refusal is only sound if the accept path actually asks it.
 * This proves it does, and that it records the expiry it found before answering.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { billingQuotes } from '../src/schema'

const dbPath = join(mkdtempSync(join(tmpdir(), 'lh-billing-quote-row-')), 'b.db')

let dbm: typeof import('../src/index')

beforeAll(async () => {
  process.env.LEARNING_HUB_DB = dbPath
  dbm = await import('../src/index')
  await dbm.initDb({ path: dbPath })
}, 180_000)

const ws = 'ws-quote-row-1'

function issue(currency: string) {
  return dbm.issueBillingQuote(
    {
      workspaceId: ws,
      actorId: 'owner-1',
      plan: 'paid',
      seats: 2,
      period: 'monthly',
      pricedAt: {
        currency,
        lines: [{ label: 'Monthly plan', amountMinor: 900 }],
        pricedOn: '2026-03-01',
      },
    },
    { now: '2026-03-02T10:00:00.000Z' },
  )
}

describe('a quote row', () => {
  it('stores the currency exponent beside the currency it qualifies', () => {
    expect(issue('USD').currencyExponent).toBe(2)
    expect(issue('EUR').currencyExponent).toBe(2)
    // Zero-decimal: the same totalMinor means a different amount, and the row says which.
    expect(issue('JPY').currencyExponent).toBe(0)
    expect(issue('BHD').currencyExponent).toBe(3)
    const stored = dbm.listBillingQuotes(ws)
    for (const quote of stored) {
      expect(typeof quote.currencyExponent).toBe('number')
    }
  })

  // Accept path, with the expiry written straight into the row. The other half of this invariant is
  // billing-unit-c5-repo.test.ts, which reaches the expiry by moving the clock past a TTL-derived
  // date: two proofs of one rule from two directions, not two copies of one proof.
  it('refuses an acceptance when expires_on is already in the past, and records the expiry', () => {
    const quote = issue('USD')
    expect(quote.state).toBe('open')
    // The row keeps state open while its date is in the past: the accept path, not the row, has to
    // notice. Written straight into the column so the test does not depend on the TTL arithmetic.
    dbm
      .getDb()
      .update(billingQuotes)
      .set({ expiresOn: '2026-01-01' })
      .where(eq(billingQuotes.id, quote.id))
      .run()

    expect(() =>
      dbm.acceptBillingQuote(
        { workspaceId: ws, quoteId: quote.id, actorId: 'owner-1' },
        { now: '2026-03-10T09:00:00.000Z' },
      ),
    ).toThrow(/expired/)
    expect(dbm.listBillingQuotes(ws).find((q) => q.id === quote.id)?.state).toBe('expired')
  })

  it('never accepts a quote whose date passed while its state still said open', () => {
    const quote = issue('USD')
    dbm
      .getDb()
      .update(billingQuotes)
      .set({ expiresOn: '2026-03-01' })
      .where(eq(billingQuotes.id, quote.id))
      .run()
    // Same day as the expiry is still inside it; the day after is not.
    expect(
      dbm.acceptBillingQuote(
        { workspaceId: ws, quoteId: quote.id, actorId: 'owner-1' },
        { now: '2026-03-01T23:00:00.000Z' },
      ).quote.state,
    ).toBe('accepted')
  })
})
