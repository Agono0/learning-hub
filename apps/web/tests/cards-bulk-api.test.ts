/**
 * POST /api/cards/bulk and GET /api/cards/browser (spec 10.17 CBR-002, CBR-003).
 *
 * The writer is covered by `packages/db/tests/card-browser.test.ts`. What only the route can show is
 * the wiring: that the count the preview names is the count the apply writes, that a confirmation
 * built on a stale count is refused instead of applied, that the typed delete word is enforced
 * server-side, and that an id which no longer exists reaches the handler as missing rather than as a
 * failed batch.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cards-bulk-')), 'test.db')

let owner: TestOwner
let db: typeof import('@learning-hub/db')
let browser: typeof import('../src/server/handlers/cards/browser/route')
let bulk: typeof import('../src/server/handlers/cards/bulk/route')

beforeAll(async () => {
  owner = await makeTestOwner()
  db = await import('@learning-hub/db')
  browser = await import('../src/server/handlers/cards/browser/route')
  bulk = await import('../src/server/handlers/cards/bulk/route')
})

let deckSeq = 0
function deckWithCards(count: number, suspended = false): number {
  const deck = db.findOrCreateDeck({ workspaceId: null }, `Bulk deck ${++deckSeq}`)
  for (let i = 0; i < count; i++) {
    db.db
      .insert(db.cards)
      .values({
        deckId: deck.id,
        type: 'basic',
        content: { basic: { front: `front ${i}`, back: `back ${i}` } },
        tags: [],
        suspended,
        due: new Date('2026-12-10T00:00:00.000Z').toISOString(),
      })
      .run()
  }
  return deck.id
}

const get = (path: string) => browser.GET(owner.request(path))
const post = (body: unknown) =>
  bulk.POST(owner.request('/api/cards/bulk', { method: 'POST', json: body }))

describe('the browser read', () => {
  it('refuses an empty filter instead of dumping the table', async () => {
    const res = await get('/api/cards/browser')
    expect(res.status).toBe(400)
  })

  it('lists the cards of one deck and states the total it counted', async () => {
    const deckId = deckWithCards(3)
    const res = await get(`/api/cards/browser?deckId=${deckId}`)
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      cards: { id: number }[]
      total: number
      totalIsFloor: boolean
    }
    expect(body.cards).toHaveLength(3)
    expect(body.total).toBe(3)
    expect(body.totalIsFloor).toBe(false)
  })

  it('clamps a page size above the maximum and says which parameter was clamped', async () => {
    const deckId = deckWithCards(1)
    const res = await get(`/api/cards/browser?deckId=${deckId}&pageSize=99999`)
    const body = (await res.json()) as { pageSize: number; warnings: string[] }
    expect(body.pageSize).toBe(200)
    expect(body.warnings).toEqual(['pageSize'])
  })
})

describe('the preview and the apply agree', () => {
  it('writes exactly the number of cards the preview named', async () => {
    const deckId = deckWithCards(4)
    const query = { deckId }
    const previewRes = await post({ mode: 'preview', query, action: { action: 'suspend' } })
    expect(previewRes.status).toBe(200)
    const preview = (await previewRes.json()) as {
      preview: { willChange: number; unchanged: number }
      fingerprint: string
    }
    expect(preview.preview.willChange).toBe(4)
    expect(preview.preview.unchanged).toBe(0)

    const applyRes = await post({
      mode: 'apply',
      query,
      action: { action: 'suspend' },
      expect: preview.fingerprint,
    })
    expect(applyRes.status).toBe(200)
    const applied = (await applyRes.json()) as { applied: number; unchanged: number }
    expect(applied.applied).toBe(preview.preview.willChange)
    expect(applied.unchanged).toBe(0)
  })

  it('counts an already-suspended card as unchanged in the preview and writes nothing to it', async () => {
    const deckId = deckWithCards(1, true)
    const res = await post({ mode: 'preview', query: { deckId }, action: { action: 'suspend' } })
    const body = (await res.json()) as { preview: { willChange: number; unchanged: number } }
    expect(body.preview.willChange).toBe(0)
    expect(body.preview.unchanged).toBe(1)
  })

  it('refuses an apply whose preview went stale instead of writing a different number', async () => {
    const deckId = deckWithCards(2)
    const query = { deckId }
    const first = (await (
      await post({ mode: 'preview', query, action: { action: 'suspend' } })
    ).json()) as { fingerprint: string }

    // Someone suspends them between the preview and the confirmation.
    const done = await post({ mode: 'apply', query, action: { action: 'suspend' } })
    expect(done.status).toBe(200)

    const stale = await post({
      mode: 'apply',
      query,
      action: { action: 'suspend' },
      expect: first.fingerprint,
    })
    expect(stale.status).toBe(409)
    const body = (await stale.json()) as { refused: string; willChange: number }
    expect(body.refused).toBe('stale-preview')
    expect(body.willChange).toBe(0)
  })
})

describe('the delete confirmation is enforced here, not only in the screen', () => {
  it('refuses a delete with no typed word and with the wrong one', async () => {
    const deckId = deckWithCards(1)
    const missing = await post({ mode: 'apply', query: { deckId }, action: { action: 'delete' } })
    expect(missing.status).toBe(400)
    const wrong = await post({
      mode: 'apply',
      query: { deckId },
      action: { action: 'delete' },
      confirm: 'yes',
    })
    expect(wrong.status).toBe(400)
  })

  it('accepts the Arabic word for an Arabic reader and refuses the English one', async () => {
    const deckId = deckWithCards(1)
    const english = await post({
      mode: 'apply',
      query: { deckId },
      action: { action: 'delete' },
      confirm: 'delete',
      locale: 'ar',
    })
    expect(english.status).toBe(400)
    const arabic = await post({
      mode: 'apply',
      query: { deckId },
      action: { action: 'delete' },
      confirm: 'حذف',
      locale: 'ar',
    })
    expect(arabic.status).toBe(200)
  })
})

describe('an id that no longer exists is reported, not fatal', () => {
  it('returns the same missing id to the preview and to the apply', async () => {
    const deckId = deckWithCards(1)
    const listed = (await (await get(`/api/cards/browser?deckId=${deckId}`)).json()) as {
      cards: { id: number }[]
    }
    const ids = [listed.cards[0]!.id, 999_999]
    const preview = (await (
      await post({ mode: 'preview', ids, action: { action: 'suspend' } })
    ).json()) as { missing: number[]; preview: { willChange: number } }
    expect(preview.missing).toEqual([999_999])
    expect(preview.preview.willChange).toBe(1)

    const applied = (await (
      await post({ mode: 'apply', ids, action: { action: 'suspend' } })
    ).json()) as { applied: number; missing: number[] }
    expect(applied.applied).toBe(1)
    expect(applied.missing).toEqual([999_999])
  })
})

describe('the undo branch, through the route', () => {
  it('restores the before states of a suspend', async () => {
    const deckId = deckWithCards(2)
    const applied = (await (
      await post({ mode: 'apply', query: { deckId }, action: { action: 'suspend' } })
    ).json()) as { applied: number; undo: unknown }
    expect(applied.applied).toBe(2)

    const undone = await post({ mode: 'undo', undo: applied.undo })
    expect(undone.status).toBe(200)
    const body = (await undone.json()) as { restored: number }
    expect(body.restored).toBe(2)

    const listed = (await (await get(`/api/cards/browser?deckId=${deckId}`)).json()) as {
      cards: { suspended: boolean }[]
    }
    expect(listed.cards.every((card) => card.suspended === false)).toBe(true)
  })

  it('refuses the undo with the reviewed-since reason and leaves the card as the action left it', async () => {
    const deckId = deckWithCards(1)
    const applied = (await (
      await post({ mode: 'apply', query: { deckId }, action: { action: 'suspend' } })
    ).json()) as { undo: { cards: { id: number }[] } }
    const cardId = applied.undo.cards[0]!.id

    const { eq } = await import('drizzle-orm')
    db.db
      .update(db.cards)
      .set({ lastReview: new Date(Date.now() + 60_000).toISOString() })
      .where(eq(db.cards.id, cardId))
      .run()

    const refused = await post({ mode: 'undo', undo: applied.undo })
    expect(refused.status).toBe(409)
    const body = (await refused.json()) as { refused: string; reviewedSince: number[] }
    expect(body.refused).toBe('reviewed-since')
    expect(body.reviewedSince).toEqual([cardId])

    const listed = (await (await get(`/api/cards/browser?deckId=${deckId}`)).json()) as {
      cards: { suspended: boolean }[]
    }
    expect(listed.cards[0]!.suspended).toBe(true)
  })

  it('refuses an undo of a delete through the route, not only in the writer', async () => {
    const deckId = deckWithCards(1)
    const listed = (await (await get(`/api/cards/browser?deckId=${deckId}`)).json()) as {
      cards: { id: number }[]
    }
    const id = listed.cards[0]!.id
    const applied = (await (
      await post({
        mode: 'apply',
        query: { deckId },
        action: { action: 'delete' },
        confirm: 'delete',
      })
    ).json()) as { applied: number; undo: unknown }
    expect(applied.applied).toBe(1)
    expect(applied.undo).toBeNull()

    const refused = await post({
      mode: 'undo',
      undo: {
        action: 'delete',
        at: new Date().toISOString(),
        cards: [
          {
            id,
            before: { deckId, tags: [], suspended: false, buryUntil: null },
            after: { deckId, tags: [], suspended: false, buryUntil: null },
          },
        ],
      },
    })
    expect(refused.status).toBe(409)
    expect(((await refused.json()) as { refused: string }).refused).toBe('not-undoable')
  })
})
