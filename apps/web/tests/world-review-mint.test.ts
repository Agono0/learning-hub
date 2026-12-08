/**
 * The review mint pays for the review row, once, and its link is checkable from the export.
 *
 * The quantity here already came from `revlog` rather than the request, so this file is not about a
 * client naming its own numbers: it is about the guard's shape and about the link. "Has this review
 * paid?" and "write the entry" used to be two statements, which two concurrent callers can both pass,
 * so the first two cases drive exactly that. The last cases keep the export honest: a ledger holding
 * both a `focus_` link and a `review_` link verifies, a link whose row was altered does not, and a
 * bare-hash row written before links existed still verifies.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { getDb } from '@learning-hub/db/client'
import { revlog } from '@learning-hub/db/schema/01-content'
import { focusSessions } from '@learning-hub/db/schema/08-addiction-helper'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { LOCAL_LEARNER } from '@learning-hub/db/learner'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-review-mint-')), 'r.db')
const SECRET = 'test-focus-ledger-secret'
process.env.FOCUS_LEDGER_SECRET = SECRET

type Modules = {
  review: typeof import('../src/server/handlers/world/verify/review/route')
  focus: typeof import('../src/server/handlers/world/verify/focus/route')
  focusStart: typeof import('../src/server/handlers/focus/route')
  ledger: typeof import('../src/server/handlers/world/ledger/route')
  db: typeof import('@learning-hub/db')
}

let M: Modules
let owner: TestOwner

type MintBody = {
  ok: boolean
  valid: boolean
  coinsAwarded: number
  alreadyCredited?: boolean
  balance: number
  reason?: string
}

beforeAll(async () => {
  owner = await makeTestOwner()
  M = {
    review: await import('../src/server/handlers/world/verify/review/route'),
    focus: await import('../src/server/handlers/world/verify/focus/route'),
    focusStart: await import('../src/server/handlers/focus/route'),
    ledger: await import('../src/server/handlers/world/ledger/route'),
    db: await import('@learning-hub/db'),
  }
})

let card = 1000
/** A committed review row, the way the review path writes one: id is epoch ms. */
function recordReview(opts: { rating?: number; timeMs?: number; cardId?: number } = {}): number {
  card += 1
  const id = Date.now()
  getDb()
    .insert(revlog)
    .values({
      id,
      cardId: opts.cardId ?? card,
      rating: opts.rating ?? 3,
      state: 0,
      elapsedDays: 0,
      scheduledDays: 1,
      timeMs: opts.timeMs ?? 5000,
      confidence: 1,
      reviewedAt: new Date().toISOString(),
    })
    .run()
  return id
}

const mintReview = async (body: Record<string, unknown>): Promise<{ status: number; body: MintBody }> => {
  const res = await M.review.POST(owner.request('/api/world/verify/review', { method: 'POST', json: body }))
  return { status: res.status, body: (await res.json()) as MintBody }
}

describe('the review mint pays the review row once', () => {
  it('pays what the row says, not what the request says', async () => {
    const revlogId = recordReview({ rating: 2, timeMs: 5000 })
    const before = M.db.getCoinBalance(LOCAL_LEARNER)
    const res = await mintReview({
      cardId: getDb().select().from(revlog).where(eq(revlog.id, revlogId)).get()!.cardId,
      revlogId,
      // Dead inputs from the old contract: a rating that would pay three coins and a duration that
      // would satisfy anything. The row's rating 2 pays one.
      rating: 4,
      elapsedMs: 999_999,
    })
    expect(res.status).toBe(200)
    expect(res.body.coinsAwarded).toBe(1)
    expect(res.body.balance).toBe(before + 1)
  })

  it('pays once when two requests arrive together', async () => {
    const revlogId = recordReview({ rating: 4, timeMs: 5000 })
    const row = getDb().select().from(revlog).where(eq(revlog.id, revlogId)).get()!
    const before = M.db.getCoinBalance(LOCAL_LEARNER)
    const [a, b] = await Promise.all([
      mintReview({ cardId: row.cardId, revlogId }),
      mintReview({ cardId: row.cardId, revlogId }),
    ])
    const credited = (a.body.coinsAwarded ?? 0) + (b.body.coinsAwarded ?? 0)
    expect(credited).toBe(3)
    expect(M.db.getCoinBalance(LOCAL_LEARNER)).toBe(before + 3)
    const ledgerRows = getDb()
      .select()
      .from(M.db.studyCoinLedger)
      .all()
      .filter((r) => r.referenceId === `review_${revlogId}`)
    expect(ledgerRows).toHaveLength(1)
  })

  it('refuses a review that was undone', async () => {
    const revlogId = recordReview({ rating: 4 })
    getDb().insert(M.db.revlogUndos).values({ revlogId, cardId: card, createdAt: new Date().toISOString() }).run()
    const res = await mintReview({ cardId: card, revlogId })
    expect(res.body.valid).toBe(false)
    expect(res.body.coinsAwarded).toBe(0)
  })

  it('refuses a review named for another card', async () => {
    const revlogId = recordReview({ rating: 4 })
    const res = await mintReview({ cardId: card + 5000, revlogId })
    expect(res.body.valid).toBe(false)
    expect(res.body.coinsAwarded).toBe(0)
  })

  it('refuses and records when there is no signing key', async () => {
    const revlogId = recordReview({ rating: 4 })
    const row = getDb().select().from(revlog).where(eq(revlog.id, revlogId)).get()!
    const before = M.db.getCoinBalance(LOCAL_LEARNER)
    delete process.env.FOCUS_LEDGER_SECRET
    try {
      const res = await mintReview({ cardId: row.cardId, revlogId })
      expect(res.status).toBe(503)
      expect(M.db.getCoinBalance(LOCAL_LEARNER)).toBe(before)
    } finally {
      process.env.FOCUS_LEDGER_SECRET = SECRET
    }
  })
})

describe('the export checks both kinds of link', () => {
  it('verifies a ledger holding a focus link and a review link', async () => {
    // A focus block, minted through its route, so the ledger holds both kinds.
    const started = await M.focusStart.POST(
      owner.request('/api/focus', { method: 'POST', json: { plannedMinutes: 25 } }),
    )
    const { session } = (await started.json()) as { session: { id: number } }
    getDb()
      .update(focusSessions)
      .set({
        startedAt: new Date(Date.now() - 25 * 60_000).toISOString(),
        endedAt: new Date().toISOString(),
        completed: true,
      })
      .where(eq(focusSessions.id, session.id))
      .run()
    const focus = await M.focus.POST(
      owner.request('/api/world/verify/focus', { method: 'POST', json: { sessionId: String(session.id) } }),
    )
    expect(focus.status).toBe(200)

    const revlogId = recordReview({ rating: 4 })
    const row = getDb().select().from(revlog).where(eq(revlog.id, revlogId)).get()!
    await mintReview({ cardId: row.cardId, revlogId })

    const res = await M.ledger.GET(owner.request('/api/world/ledger'))
    const body = (await res.json()) as { chainValid: boolean; transactions: { signature: string }[] }
    expect(body.chainValid).toBe(true)
    expect(body.transactions.some((t) => t.signature.startsWith('v2:'))).toBe(true)
  })

  it('fails when a review row a link was written over is altered', async () => {
    const revlogId = recordReview({ rating: 2, timeMs: 5000 })
    const row = getDb().select().from(revlog).where(eq(revlog.id, revlogId)).get()!
    const minted = await mintReview({ cardId: row.cardId, revlogId })
    expect(minted.body.coinsAwarded).toBe(1)
    // The rating the link was written over changes, so the quantity it binds no longer matches.
    getDb().update(revlog).set({ rating: 4 }).where(eq(revlog.id, revlogId)).run()
    const altered = await M.ledger.GET(owner.request('/api/world/ledger'))
    const alteredBody = (await altered.json()) as { chainValid: boolean; chainBrokenAt?: number }
    expect(alteredBody.chainValid).toBe(false)
    // Restore the row, so the case below is about an older bare-hash row rather than about this edit.
    getDb().update(revlog).set({ rating: 2 }).where(eq(revlog.id, revlogId)).run()
    const restored = await M.ledger.GET(owner.request('/api/world/ledger'))
    expect(((await restored.json()) as { chainValid: boolean }).chainValid).toBe(true)
  })

  it('still verifies a bare-hash row written before links existed', async () => {
    M.db.recordCoinTransaction({
      userId: LOCAL_LEARNER,
      amount: 5,
      reason: 'welcome_bonus',
      referenceId: 'legacy-bare',
    })
    const res = await M.ledger.GET(owner.request('/api/world/ledger'))
    const body = (await res.json()) as { chainValid: boolean; transactions: { signature: string }[] }
    expect(body.chainValid).toBe(true)
    expect(body.transactions.some((t) => !t.signature.startsWith('v2:'))).toBe(true)
  })
})

describe('a review from another named workspace', () => {
  it('is refused like a review that is not there, and pays nothing', async () => {
    // The review service writes the review's workspace from the card's deck, so the caller cannot
    // steer it. A named workspace that is not the caller's is refused; the install's own null pool
    // is admitted, which the cases above exercise.
    const revlogId = recordReview({ rating: 4, timeMs: 5000 })
    getDb()
      .update(revlog)
      .set({ workspaceId: 'ws-somebody-else' })
      .where(eq(revlog.id, revlogId))
      .run()
    const row = getDb().select().from(revlog).where(eq(revlog.id, revlogId)).get()!
    const before = M.db.getCoinBalance(LOCAL_LEARNER)
    const res = await mintReview({ cardId: row.cardId, revlogId })
    expect(res.status).toBe(200)
    expect(res.body.valid).toBe(false)
    expect(res.body.coinsAwarded).toBe(0)
    expect(res.body.reason).toBe('No such review for this card')
    expect(M.db.getCoinBalance(LOCAL_LEARNER)).toBe(before)
  })
})
