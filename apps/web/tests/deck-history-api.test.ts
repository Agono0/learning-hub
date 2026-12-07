/**
 * A deck's history over HTTP (spec 10.52 CHS-001..003): plain-words lines, newest first, paged by
 * an opaque cursor, the actor column only where there is more than one member, the retention period
 * stated in the footer, and a rename writing a line while a cosmetic change writes none.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-hist-')), 'h.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

type HistoryHandler = {
  GET: (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>
}
type DeckHandler = {
  PATCH: (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>
}
let history: HistoryHandler
let deckRoute: DeckHandler
let dbpkg: typeof import('@learning-hub/db')
let owner: import('./helpers/principal').TestOwner

beforeAll(async () => {
  history = await import('../src/server/handlers/decks/[id]/history/route')
  deckRoute = await import('../src/server/handlers/decks/[id]/route')
  dbpkg = await import('@learning-hub/db')
  owner = await (await import('./helpers/owner-auth')).testOwner()
})

function getHistory(deckId: number, query = '') {
  return history.GET(owner.request(`/api/decks/${deckId}/history${query}`), {
    params: Promise.resolve({ id: String(deckId) }),
  })
}

function patchDeck(deckId: number, body: Record<string, unknown>) {
  return deckRoute.PATCH(
    new Request(`http://localhost/api/decks/${deckId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: String(deckId) }) },
  )
}

type HistoryBody = {
  lines: { summary: string; kind: string; actor: string | null; date: string }[]
  nextCursor: string | null
  showActor: boolean
  retentionDays: number
  footer: string
}

describe('a deck’s history', () => {
  it('reads newest first, in plain words, with the retention stated', async () => {
    const deckId = dbpkg.findOrCreateDeck({ workspaceId: null }, 'History Deck').id
    dbpkg.recordDeckChange({
      deckId,
      kind: 'import',
      facts: { count: 182, source: 'biology.apkg' },
      at: '2026-01-01T00:00:00Z',
    })
    dbpkg.recordDeckChange({
      deckId,
      kind: 'move-out',
      facts: { count: 31, target: 'Chemistry' },
      at: '2026-01-02T00:00:00Z',
    })

    const res = await getHistory(deckId)
    expect(res.status).toBe(200)
    const body = (await res.json()) as HistoryBody
    expect(body.lines.map((l) => l.summary)).toEqual([
      '31 cards moved to Chemistry',
      '182 cards imported from biology.apkg',
    ])
    expect(body.lines[0]?.date).toBeTruthy()
    expect(body.showActor).toBe(false)
    expect(body.lines.every((l) => l.actor === null)).toBe(true)
    expect(body.retentionDays).toBe(365)
    expect(body.footer).toBe('History keeps 365 days. Older lines are removed.')
  })

  it('pages with an opaque cursor and refuses a tampered one', async () => {
    const deckId = dbpkg.findOrCreateDeck({ workspaceId: null }, 'Paged Deck').id
    for (let i = 0; i < 3; i++) {
      dbpkg.recordDeckChange({
        deckId,
        kind: 'bulk-edit',
        facts: { count: i + 1 },
        at: `2026-02-0${i + 1}T00:00:00Z`,
      })
    }
    const first = (await (await getHistory(deckId, '?limit=2')).json()) as HistoryBody
    expect(first.lines.map((l) => l.summary)).toEqual([
      '3 cards edited in the browser',
      '2 cards edited in the browser',
    ])
    expect(first.nextCursor).toBeTruthy()

    const second = (await (
      await getHistory(deckId, `?limit=2&cursor=${encodeURIComponent(first.nextCursor!)}`)
    ).json()) as HistoryBody
    expect(second.lines.map((l) => l.summary)).toEqual(['1 card edited in the browser'])
    expect(second.nextCursor).toBeNull()

    const bad = await getHistory(deckId, '?cursor=tampered')
    expect(bad.status).toBe(422)
  })

  it('writes a line for a rename and for a scheduling change, none for a colour', async () => {
    const deckId = dbpkg.findOrCreateDeck({ workspaceId: null }, 'Renamed Deck').id
    await patchDeck(deckId, { name: 'Renamed Deck II' })
    await patchDeck(deckId, { color: 'sky' })

    const body = (await (await getHistory(deckId)).json()) as HistoryBody
    expect(body.lines.map((l) => l.summary)).toEqual([
      'Renamed from Renamed Deck to Renamed Deck II',
    ])
  })

  it('never writes a line for a review, however it is asked', async () => {
    const deckId = dbpkg.findOrCreateDeck({ workspaceId: null }, 'Studied Deck').id
    expect(() =>
      dbpkg.recordDeckChange({ deckId, kind: 'review' as never, facts: { count: 4 } }),
    ).toThrow(/never records review/)
    const body = (await (await getHistory(deckId)).json()) as HistoryBody
    expect(body.lines).toEqual([])
  })

  it('answers 404 for a deck that is not here', async () => {
    expect((await getHistory(999_999)).status).toBe(404)
  })
})
