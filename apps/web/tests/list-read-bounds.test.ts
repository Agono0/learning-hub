/**
 * Two list reads that used to fetch more than the answer needed.
 *
 * GET /api/cards?tags=... filtered tags in memory after the limit, so a tag
 * search only ever looked at the newest page of cards and a matching card
 * older than that page never came back. The filter is in SQL now.
 *
 * GET /api/sessions?from=&to= read every session ever recorded and filtered
 * the dates in memory. The bounds go to the query now.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-list-bounds-')), 'b.db')

type D = typeof import('@learning-hub/db')
let M: {
  db: D
  cards: typeof import('../src/server/handlers/cards/route')
  sessions: typeof import('../src/server/handlers/sessions/route')
}
const taggedId = { value: 0 }

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const cards = await import('../src/server/handlers/cards/route')
  const sessions = await import('../src/server/handlers/sessions/route')
  M = { db, cards, sessions }

  const [deck] = db.db.insert(db.decks).values({ name: 'Bounds' }).returning().all()
  // The tagged card is created first, so it is the oldest and falls outside the
  // newest-page read the handler used to do before filtering.
  const [tagged] = db.db
    .insert(db.cards)
    .values({
      deckId: deck!.id,
      type: 'basic',
      content: { basic: { front: 'needle', back: 'a' } } as never,
      tags: ['needle', 'shared'],
      createdAt: '2026-01-01T00:00:00.000Z',
      due: '2026-01-01T00:00:00.000Z',
    })
    .returning()
    .all()
  taggedId.value = tagged!.id
  db.db.transaction((tx) => {
    for (let i = 0; i < 250; i++) {
      tx.insert(db.cards)
        .values({
          deckId: deck!.id,
          type: 'basic',
          content: { basic: { front: `filler ${i}`, back: 'a' } } as never,
          tags: i === 0 ? ['shared'] : [],
          createdAt: `2026-02-01T00:00:${String(i % 60).padStart(2, '0')}.000Z`,
          due: '2026-02-01T00:00:00.000Z',
        })
        .run()
    }
  })

  const seed = (id: string, localDate: string) =>
    db.db
      .insert(db.focusSessionRecords)
      .values({
        id,
        startedAt: `${localDate}T09:00:00.000Z`,
        endedAt: `${localDate}T10:00:00.000Z`,
        localDate,
        plannedMinutes: 60,
        focusedSeconds: 3600,
        createdAt: `${localDate}T10:00:00.000Z`,
      })
      .run()
  seed('s-jan', '2026-01-05')
  seed('s-feb', '2026-02-05')
  seed('s-mar', '2026-03-05')
})

describe('GET /api/cards tag filter', () => {
  const list = async (query: string) => {
    const res = await M.cards.GET(new Request(`http://localhost/api/cards${query}`))
    expect(res.status).toBe(200)
    return ((await res.json()) as { cards: Array<{ id: number; tags: string[] }> }).cards
  }

  it('finds a matching card that is older than the newest page', async () => {
    const cards = await list('?tags=needle')
    expect(cards.map((c) => c.id)).toContain(taggedId.value)
    expect(cards.every((c) => c.tags.includes('needle'))).toBe(true)
  })

  it('requires every requested tag', async () => {
    expect((await list('?tags=needle,shared')).map((c) => c.id)).toEqual([taggedId.value])
    expect(await list('?tags=needle,absent')).toEqual([])
  })
})

describe('GET /api/sessions date bounds', () => {
  const list = async (query: string) => {
    const res = await M.sessions.GET(new Request(`http://localhost/api/sessions${query}`))
    expect(res.status).toBe(200)
    return ((await res.json()) as { sessions: Array<{ id: string }> }).sessions.map((s) => s.id)
  }

  it('returns only the sessions inside the requested range', async () => {
    expect(await list('?from=2026-02-01&to=2026-02-28')).toEqual(['s-feb'])
    expect(await list('?from=2026-02-01')).toEqual(['s-mar', 's-feb'])
    expect(await list('?to=2026-01-31')).toEqual(['s-jan'])
  })

  it('reads through the bounded query, not the unbounded list', () => {
    const src = readFileSync(
      new URL('../src/server/handlers/sessions/route.ts', import.meta.url),
      'utf8',
    )
    expect(src).toContain('listSessionRecordsBetween(fromDay, toDay, writeScope(principal).workspaceId)')
    expect(src).not.toMatch(/listSessionRecords\(\s*\)/)
  })
})
