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

async function get(): Promise<{ status: number; body: Payload }> {
  const res = await M.ledger.GET(new Request('http://localhost/api/world/ledger'))
  return { status: res.status, body: (await res.json()) as Payload }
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
