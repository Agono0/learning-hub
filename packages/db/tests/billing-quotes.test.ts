/**
 * Quotes as rows (QTE-001 to QTE-003, spec 15.65).
 *
 * The core decides; this proves the rows keep the decisions: the number is the workspace's own
 * sequence, the state is read at list time rather than stored stale, acceptance is one way, and a
 * quote with no prices writes nothing at all.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

import {
  acceptBillingQuote,
  initDb,
  issueBillingQuote,
  listBillingQuotes,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

const pricedAt = {
  currency: 'USD',
  lines: [{ label: 'Team, monthly', amountMinor: 1200 }],
}

function issue(workspaceId: string, today: string) {
  return issueBillingQuote(
    {
      workspaceId,
      plan: 'team',
      seats: 3,
      period: 'monthly',
      pricedAt,
      issuedBy: 'u-owner',
    },
    { db, now: `${today}T09:00:00.000Z` },
  )
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-billing-quotes-')), 'v.db') })
  setDb(db)
})

describe('a quote as a row', () => {
  it('numbers each workspace its own sequence and lists the newest first', () => {
    const first = issue('ws-quotes', '2026-12-08')
    expect(first.number).toBe('Q-2026-0001')
    expect(first.state).toBe('open')
    const second = issue('ws-quotes', '2026-12-09')
    expect(second.number).toBe('Q-2026-0002')
    // A second workspace starts at one: the sequence is the workspace's, not the install's.
    expect(issue('ws-other', '2026-12-09').number).toBe('Q-2026-0001')
    expect(listBillingQuotes('ws-quotes', { db, now: '2026-12-10T00:00:00.000Z' }).map((q) => q.number)).toEqual([
      'Q-2026-0002',
      'Q-2026-0001',
    ])
  })

  it('records the day the quote was issued, which is the day its prices were read', () => {
    const quote = listBillingQuotes('ws-quotes', { db, now: '2026-12-10T00:00:00.000Z' })[0]!
    expect(quote.issuedOn).toBe('2026-12-09')
    expect(quote.totalMinor).toBe(1200)
    expect(quote.lines).toEqual([{ label: 'Team, monthly', amountMinor: 1200 }])
  })

  it('accepts an open quote once and refuses the second time', () => {
    const quote = listBillingQuotes('ws-quotes', { db, now: '2026-12-10T00:00:00.000Z' })[0]!
    const accepted = acceptBillingQuote(
      { workspaceId: 'ws-quotes', quoteId: quote.id, actorId: 'u-owner' },
      { db, now: '2026-12-10T10:00:00.000Z' },
    )
    expect(accepted).toMatchObject({ acceptedOn: '2026-12-10', state: 'accepted' })
    expect(() =>
      acceptBillingQuote(
        { workspaceId: 'ws-quotes', quoteId: quote.id, actorId: 'u-owner' },
        { db, now: '2026-12-11T10:00:00.000Z' },
      ),
    ).toThrow()
  })

  it('reports a quote as expired the day after it expires, without writing to it', () => {
    const quote = listBillingQuotes('ws-quotes', { db, now: '2027-02-01T00:00:00.000Z' })[0]!
    expect(quote.state).toBe('expired')
    expect(quote.acceptedOn).toBe('2026-12-10')
  })

  it('writes nothing when there are no prices to quote', () => {
    const before = listBillingQuotes('ws-empty', { db }).length
    expect(() =>
      issueBillingQuote(
        {
          workspaceId: 'ws-empty',
          plan: 'team',
          seats: 3,
          period: 'monthly',
          pricedAt: { currency: 'USD', lines: [] },
          issuedBy: 'u-owner',
        },
        { db, now: '2026-12-08T09:00:00.000Z' },
      ),
    ).toThrow()
    expect(listBillingQuotes('ws-empty', { db }).length).toBe(before)
  })
})
