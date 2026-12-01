/**
 * GET /api/world/ledger handler integration test (ECO-309): the signed coin
 * history exports oldest-first with a chain-verification result, and an empty
 * ledger exports as a valid empty chain.
 * Harness shape copied from apps/web/tests/insights-handler.test.ts.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-world-ledger-test-')), 'ledger.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  ledger: typeof import('../src/server/handlers/world/ledger/route')
  db: typeof import('@learning-hub/db')
}
let M: Modules

type Row = {
  id: number
  amount: number
  balanceAfter: number
  reason: string
  referenceId: string | null
  signature: string
  createdAt: string
}
type Payload = { ok: boolean; count: number; chainValid: boolean; transactions: Row[] }
type PagePayload = {
  ok: boolean
  count: number
  offset: number
  hasMore: boolean
  transactions: Row[]
}

async function get(): Promise<{ status: number; body: Payload }> {
  const res = await M.ledger.GET(Req('http://localhost/api/world/ledger'))
  return { status: res.status, body: (await res.json()) as Payload }
}

async function getPage(query: string): Promise<{ status: number; body: PagePayload }> {
  const res = await M.ledger.GET(Req(`http://localhost/api/world/ledger${query}`))
  return { status: res.status, body: (await res.json()) as PagePayload }
}

beforeAll(async () => {
  M = {
    ledger: await import('../src/server/handlers/world/ledger/route'),
    db: await import('@learning-hub/db'),
  }
})

describe('GET /api/world/ledger (ECO-309 export)', () => {
  it('exports a fresh ledger as the seeded welcome row with a valid chain', async () => {
    // Migration 016 seeds a 50-coin welcome bonus for the default user, so a
    // new database holds exactly one signed row.
    const { status, body } = await get()
    expect(status).toBe(200)
    expect(body.ok).toBe(true)
    expect(body.count).toBe(1)
    expect(body.chainValid).toBe(true)
    expect(body.transactions[0]!.reason).toBe('welcome_bonus')
    expect(body.transactions[0]!.balanceAfter).toBe(50)
  })

  it('exports the full signed history oldest first, with the chain intact', async () => {
    M.db.recordCoinTransaction({ amount: 100, reason: 'verified_review', referenceId: 'rev-1' })
    M.db.recordCoinTransaction({ amount: 50, reason: 'verified_focus_block', referenceId: 'foc-1' })
    M.db.recordCoinTransaction({ amount: -30, reason: 'market_purchase', referenceId: 'item-1' })

    const { status, body } = await get()
    expect(status).toBe(200)
    expect(body.count).toBe(4)
    expect(body.chainValid).toBe(true)

    // Oldest first: ids ascend through the export.
    const ids = body.transactions.map((r) => r.id)
    expect([...ids]).toEqual([...ids].sort((a, b) => a - b))
    expect(body.transactions.map((r) => r.referenceId)).toEqual([
      'welcome',
      'rev-1',
      'foc-1',
      'item-1',
    ])

    // The signed fields a person needs to re-verify the chain are present.
    for (const row of body.transactions) {
      expect(row.signature).toMatch(/^[0-9a-f]{64}$/)
      expect(typeof row.balanceAfter).toBe('number')
      expect(row.createdAt).toBeTruthy()
    }
  })

  it('serves newest-first pages with hasMore when limit or offset is given', async () => {
    // Four rows exist by now: welcome seed + the three recorded above.
    const page1 = await getPage('?limit=2')
    expect(page1.status).toBe(200)
    expect(page1.body.count).toBe(2)
    expect(page1.body.offset).toBe(0)
    expect(page1.body.hasMore).toBe(true)
    expect(page1.body.transactions.map((r) => r.referenceId)).toEqual(['item-1', 'foc-1'])

    const page2 = await getPage('?limit=2&offset=2')
    expect(page2.body.hasMore).toBe(false)
    expect(page2.body.transactions.map((r) => r.referenceId)).toEqual(['rev-1', 'welcome'])

    // Pages do not overlap.
    const ids = new Set(page1.body.transactions.map((r) => r.id))
    expect(page2.body.transactions.every((r) => !ids.has(r.id))).toBe(true)

    // An offset past the end pages cleanly to nothing.
    const pastEnd = await getPage('?limit=2&offset=99')
    expect(pastEnd.body.count).toBe(0)
    expect(pastEnd.body.hasMore).toBe(false)
  })

  it('rejects invalid paging params', async () => {
    expect((await getPage('?limit=0')).status).toBe(400)
    expect((await getPage('?offset=-1')).status).toBe(400)
    expect((await getPage('?limit=abc')).status).toBe(400)
  })

  it('paging the list read stays consistent with the export order', async () => {
    const rows = M.db.getCoinTransactions('default', 2, 1)
    // The list read is newest first; skipping one row drops the newest.
    const { body } = await get()
    expect(rows.map((r) => r.id)).toEqual(
      body.transactions
        .map((r) => r.id)
        .reverse()
        .slice(1, 3),
    )
  })
})
