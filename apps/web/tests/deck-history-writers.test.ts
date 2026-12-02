/**
 * The writers that make a deck's history real (spec 10.52 CHS-001 rule 1, CHS-003 rule 2): an
 * import opens the deck's log with the line that made it, and a find-and-replace run is one line
 * for the run rather than one per card.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-writers-')), 'w.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let importRoute: { POST: (req: Request) => Promise<Response> }
let replaceRoute: { POST: (req: Request) => Promise<Response> }
let historyRoute: {
  GET: (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>
}
let dbpkg: typeof import('@learning-hub/db')
let owner: import('./helpers/principal').TestOwner

beforeAll(async () => {
  importRoute = await import('../src/server/handlers/import/route')
  replaceRoute = await import('../src/server/handlers/cards/bulk-replace/route')
  historyRoute = await import('../src/server/handlers/decks/[id]/history/route')
  dbpkg = await import('@learning-hub/db')
  owner = await (await import('./helpers/owner-auth')).testOwner()
})

const post = (path: string, body: Record<string, unknown>) =>
  new Request(`http://localhost${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

async function history(deckId: number) {
  const res = await historyRoute.GET(owner.request(`/api/decks/${deckId}/history`), {
    params: Promise.resolve({ id: String(deckId) }),
  })
  return (await res.json()) as { lines: { summary: string; kind: string }[] }
}

describe('writers', () => {
  it('opens an imported deck with the line that made it', async () => {
    const res = await importRoute.POST(
      post('/api/import', {
        kind: 'txt',
        payload: 'Q: one\nA: uno\nQ: two\nA: dos',
        deckName: 'Imported Biology',
      }),
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as { deckId: number; imported: number }
    expect(body.imported).toBeGreaterThan(0)

    const lines = await history(body.deckId)
    expect(lines.lines).toHaveLength(1)
    expect(lines.lines[0]?.kind).toBe('import')
    expect(lines.lines[0]?.summary).toContain(`${body.imported} cards imported from`)
  })

  it('writes one line for a find-and-replace run, not one per card', async () => {
    const deckId = dbpkg.findOrCreateDeck('Replace Deck').id
    dbpkg.createBasicCards(deckId, 'Q: one\nA: uno\nQ: one more\nA: dos')

    const res = await replaceRoute.POST(
      owner.request(
        '/api/cards/bulk-replace',
        { method: 'POST' },
        {
          'content-type': 'application/json',
        },
      ) instanceof Request
        ? post('/api/cards/bulk-replace', {
            deckId,
            field: 'basic.front',
            find: 'one',
            replace: 'uno',
            confirm: true,
          })
        : post('/api/cards/bulk-replace', {
            deckId,
            field: 'basic.front',
            find: 'one',
            replace: 'uno',
            confirm: true,
          }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { count: number; ran: boolean }
    expect(body.ran).toBe(true)

    const lines = await history(deckId)
    const bulk = lines.lines.filter((l) => l.kind === 'bulk-edit')
    expect(bulk).toHaveLength(1)
    expect(bulk[0]?.summary).toContain('edited in the browser')
  })
})
