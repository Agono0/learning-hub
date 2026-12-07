/**
 * A key's scopes bound what it can do on the personal-learning core.
 *
 * Every request here is real: a real key row minted in the temp database, resolved by the real
 * `resolvePrincipal`, against the real handlers. Nothing stubs the principal and nothing asserts on
 * a mock, because a mocked capability assertion shows what the test believes rather than what the
 * route does.
 *
 * The claim: a key minted for `deck:read` reaches the core as a reader (`content.read`, which that
 * scope carries) and is refused everything else with `capability_missing` — in particular it cannot
 * sit an exam as its owner. The same request is then made by the owner's own session and succeeds,
 * so the refusal is the key's scopes and not a broken route.
 */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-key-bounds-')), 'k.db')

const example = (f: string) =>
  readFileSync(resolve(__dirname, '../../../curricula/examples', f), 'utf8')

type Handler = {
  GET?: (req: Request, ctx?: unknown) => Promise<Response>
  POST?: (req: Request, ctx?: unknown) => Promise<Response>
  PATCH?: (req: Request, ctx?: unknown) => Promise<Response>
  PUT?: (req: Request, ctx?: unknown) => Promise<Response>
  DELETE?: (req: Request, ctx?: unknown) => Promise<Response>
}

let owner: TestOwner
let deckKey = ''
let pageKey = ''
let workspaceId = ''
let courseId = 0

let examRoute: Handler
let cardsRoute: Handler
let cardRoute: Handler
let notesRoute: Handler
let noteRoute: Handler
let decksRoute: Handler
let auditRoute: Handler
let backupRoute: Handler
let adminStorage: Handler
let restorePoints: Handler
let homeNote: Handler
let importRoute: Handler

/** A request carrying a real minted key, the way an agent calls the API. */
const asKey = (key: string, path: string, init: { method?: string; body?: unknown } = {}) =>
  new Request(`http://localhost:3000${path}`, {
    method: init.method ?? 'GET',
    headers: {
      host: 'localhost:3000',
      authorization: `Bearer ${key}`,
      'content-type': 'application/json',
      'sec-fetch-site': 'same-origin',
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  })

const ctx = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) })
const code = async (res: Response) => ((await res.clone().json()) as { code?: string }).code

beforeAll(async () => {
  owner = await makeTestOwner()
  const db = await import('@learning-hub/db')
  // A real workspace, created the way the app creates one: its id is the ULID the page routes
  // parse, and the owner is seated in it, so the seat checks have something true to answer.
  const workspaces = await import('@/server/handlers/workspaces/route')
  workspaceId = (
    await (
      await workspaces.POST(
        owner.request('/api/workspaces', {
          method: 'POST',
          json: { action: 'create', name: 'Core' },
        }),
      )
    ).json()
  ).workspace.id

  deckKey = db.apiKeysRepo.createApiKey({
    workspaceId,
    principalId: owner.actorId,
    label: 'deck reader',
    scopes: ['deck:read'],
  }).value
  pageKey = db.apiKeysRepo.createApiKey({
    workspaceId,
    principalId: owner.actorId,
    label: 'page reader',
    scopes: ['page:read'],
  }).value

  const examMod = await import('@/server/handlers/curriculum/courses/[id]/exam/route')
  const cardsMod = await import('@/server/handlers/cards/route')
  const cardMod = await import('@/server/handlers/cards/[id]/route')
  const notesMod = await import('@/server/handlers/notes/route')
  const noteMod = await import('@/server/handlers/notes/[id]/route')
  const decksMod = await import('@/server/handlers/decks/route')
  const auditMod = await import('@/server/handlers/audit/route')
  const backupMod = await import('@/server/handlers/backup/workspace/route')
  const storageMod = await import('@/server/handlers/admin/storage/route')
  const restoreMod = await import('@/server/handlers/admin/restore-points/route')
  const homeNoteMod = await import('@/server/handlers/home/note/route')
  const importMod = await import('@/server/handlers/curriculum/import/route')

  examRoute = { GET: examMod.GET, POST: examMod.POST }
  cardsRoute = {
    GET: cardsMod.GET,
    POST: cardsMod.POST,
    PUT: cardsMod.PUT,
    DELETE: cardsMod.DELETE,
  }
  cardRoute = { GET: cardMod.GET, PATCH: cardMod.PATCH, DELETE: cardMod.DELETE }
  notesRoute = { GET: notesMod.GET, POST: notesMod.POST }
  noteRoute = { GET: noteMod.GET, PATCH: noteMod.PATCH, DELETE: noteMod.DELETE }
  decksRoute = { GET: decksMod.GET, POST: decksMod.POST }
  auditRoute = { GET: auditMod.GET }
  backupRoute = { GET: backupMod.GET }
  adminStorage = { GET: storageMod.GET }
  restorePoints = { GET: restoreMod.GET }
  homeNote = { GET: homeNoteMod.GET, PUT: homeNoteMod.PUT }
  importRoute = { POST: importMod.POST }

  const imported = await (
    await importRoute.POST!(
      owner.request('/api/curriculum/import', {
        method: 'POST',
        json: { text: example('sql-essentials.yaml'), filename: 'sql.yaml' },
      }),
    )
  ).json()
  courseId = imported.report.courseId
})

describe('a deck:read key on the core', () => {
  it('is refused an exam sitting, and the owner session succeeds on the same request', async () => {
    const body = { answers: [{ choice: 1 }, { text: 'left join' }, { value: true }] }

    const refused = await examRoute.POST!(
      asKey(deckKey, `/api/curriculum/courses/${courseId}/exam`, { method: 'POST', body }),
      ctx(courseId),
    )
    expect(refused.status).toBe(403)
    expect(await code(refused)).toBe('capability_missing')

    const allowed = await examRoute.POST!(
      owner.request(`/api/curriculum/courses/${courseId}/exam`, { method: 'POST', json: body }),
      ctx(courseId),
    )
    expect(allowed.status).toBe(200)
    expect(await allowed.json()).toMatchObject({ score: 1, passed: true })
  })

  it('is refused a card create, edit and delete', async () => {
    const cases: [string, Handler, string][] = [
      ['POST', cardsRoute, '/api/cards'],
      ['PUT', cardsRoute, '/api/cards'],
      ['DELETE', cardsRoute, '/api/cards?ids=1'],
      ['PATCH', cardRoute, '/api/cards/1'],
      ['DELETE', cardRoute, '/api/cards/1'],
    ]
    for (const [method, route, path] of cases) {
      const fn = route[method as keyof Handler]!
      const res = await fn(asKey(deckKey, path, { method, body: {} }), ctx(1))
      expect(res.status, `${method} ${path}`).toBe(403)
      expect(await code(res), `${method} ${path}`).toBe('capability_missing')
    }
  })

  it('still reads cards, which is what deck:read is for', async () => {
    const res = await cardsRoute.GET!(asKey(deckKey, '/api/cards?deckId=1'), ctx(1))
    expect(res.status).toBe(200)
  })

  it('is refused a note create, edit and delete', async () => {
    const cases: [string, Handler, string][] = [
      ['POST', notesRoute, '/api/notes'],
      ['PATCH', noteRoute, '/api/notes/1'],
      ['DELETE', noteRoute, '/api/notes/1'],
    ]
    for (const [method, route, path] of cases) {
      const fn = route[method as keyof Handler]!
      const res = await fn(asKey(deckKey, path, { method, body: {} }), ctx(1))
      expect(res.status, `${method} ${path}`).toBe(403)
      expect(await code(res), `${method} ${path}`).toBe('capability_missing')
    }
  })

  it('is refused a deck write, which the deck routes already bounded', async () => {
    const res = await decksRoute.POST!(asKey(deckKey, '/api/decks', { method: 'POST', body: {} }))
    expect(res.status).toBe(403)
  })
})

describe('a page:read key cannot read a workspace log through its owner seat', () => {
  it('refuses the key on every route requireWorkspaceOwner guards', async () => {
    // home/note has no read: its write is what the guard covers, so it is driven as a PUT.
    const routes: [string, Handler, string, string][] = [
      ['audit', auditRoute, `/api/audit?workspaceId=${workspaceId}`, 'GET'],
      ['backup', backupRoute, `/api/backup/workspace?workspaceId=${workspaceId}`, 'GET'],
      ['admin/storage', adminStorage, `/api/admin/storage?workspaceId=${workspaceId}`, 'GET'],
      [
        'admin/restore-points',
        restorePoints,
        `/api/admin/restore-points?workspaceId=${workspaceId}`,
        'GET',
      ],
      ['home/note', homeNote, `/api/home/note?workspaceId=${workspaceId}`, 'PUT'],
    ]
    for (const [name, route, path, method] of routes) {
      const fn = route[method as keyof Handler]!
      const res = await fn(
        asKey(pageKey, path, { method, body: method === 'GET' ? undefined : {} }),
      )
      expect(res.status, name).toBe(403)
      // The route refuses the key, and which refusal depends on where the check is written: a
      // helper that reads the key's authority names the missing capability, and a route that reads
      // nothing is refused at the end of the request by `withRoute` (#5718).
      expect(['capability_missing', 'key_route_ungated'], name).toContain(await code(res))
    }
  })

  it('lets the owner session read the same workspace log', async () => {
    const res = await auditRoute.GET!(owner.request(`/api/audit?workspaceId=${workspaceId}`))
    expect(res.status).toBe(200)
  })
})

describe('a page:read key on a family with no local wrapper', () => {
  // The control for the nearby seam: this family passes its capability straight to `lib/auth`, so the
  // read is granted and the write refused by the same scope map. If this pair ever answers alike, the
  // scope map changed, not the nearby wrapper.
  it('reads notes and is refused creating one', async () => {
    const notes = await import('@/server/handlers/notes/route')
    const read = await notes.GET(asKey(pageKey, '/api/notes'))
    expect(read.status, 'GET /api/notes').toBe(200)

    const write = await notes.POST(
      asKey(pageKey, '/api/notes', { method: 'POST', body: { title: 'draft' } }),
    )
    expect(write.status, 'POST /api/notes').toBe(403)
    expect(await code(write)).toBe('capability_missing')
  })
})
