/** /api/ink strokes and presets against an isolated temp database. CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { encodeStroke, type InkStroke } from '@learning-hub/core/ink/index'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ink-')), 'api.db')

type Strokes = typeof import('@/server/handlers/ink/[ownerType]/[ownerId]/strokes/route')
type Presets = typeof import('@/server/handlers/ink/presets/route')
let S: Strokes
let P: Presets

beforeAll(async () => {
  S = await import('@/server/handlers/ink/[ownerType]/[ownerId]/strokes/route')
  P = await import('@/server/handlers/ink/presets/route')
})

const ctx = (ownerType: string, ownerId: string) => ({
  params: Promise.resolve({ ownerType, ownerId }),
})
const url = (q = '') => `http://localhost/api/ink/note/n1/strokes${q}`
const withBody = (
  method: string,
  body: unknown,
  headers: Record<string, string> = ownerHeaders(),
) =>
  new Request(url(), {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })

const stroke = (id: string): InkStroke => ({
  id,
  kind: 'pen',
  color: '#000000',
  width: 2,
  points: [
    { x: 1, y: 2, p: 0.5, t: 0 },
    { x: 5, y: 6, p: 0.7, t: 12 },
  ],
})
const item = (id: string) => ({ id, payload: encodeStroke(stroke(id)) })
const get = (q = '') => S.GET(new Request(url(q), { headers: ownerHeaders() }), ctx('note', 'n1'))

describe('/api/ink strokes', () => {
  it('404s a page that has no strokes yet', async () => {
    expect((await get()).status).toBe(404)
  })

  it('needs a size for a new page', async () => {
    const res = await S.PUT(withBody('PUT', { append: [item('a')] }), ctx('note', 'n1'))
    expect(res.status).toBe(400)
  })

  it('saves a batch, reloads it in order, and a retry is idempotent', async () => {
    const body = { width: 1000, height: 640, append: [item('a'), item('b'), item('c')] }
    const first = await S.PUT(withBody('PUT', body), ctx('note', 'n1'))
    expect(first.status).toBe(201)
    expect(await first.json()).toMatchObject({ appended: 3, strokes: 3 })
    const retry = await S.PUT(withBody('PUT', body), ctx('note', 'n1'))
    expect(retry.status).toBe(200)
    expect(await retry.json()).toMatchObject({ appended: 0, strokes: 3 })
    const loaded = (await (await get()).json()) as {
      page: { width: number }
      strokes: { id: string }[]
    }
    expect(loaded.strokes.map((s) => s.id)).toEqual(['a', 'b', 'c'])
    expect(loaded.page.width).toBe(1000)
  })

  it('refuses a batch with one bad stroke and leaves the page unchanged', async () => {
    const res = await S.PUT(
      withBody('PUT', { append: [item('d'), { id: 'e', payload: { v: 7 } }] }),
      ctx('note', 'n1'),
    )
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ code: 'bad-payload', index: 1 })
    const loaded = (await (await get()).json()) as { strokes: unknown[] }
    expect(loaded.strokes).toHaveLength(3)
  })

  it('refuses a bad owner, a bad page number and a bad size', async () => {
    const badOwner = await S.PUT(withBody('PUT', { width: 1, height: 1 }), ctx('hacker', 'n1'))
    expect(badOwner.status).toBe(400)
    const badId = await S.PUT(withBody('PUT', { width: 1, height: 1 }), ctx('note', '../x'))
    expect(badId.status).toBe(400)
    const badPage = await S.GET(
      new Request(url('?page=-1'), { headers: ownerHeaders() }),
      ctx('note', 'n1'),
    )
    expect(badPage.status).toBe(400)
    const badSize = await S.PUT(withBody('PUT', { width: 0, height: 5 }), ctx('note', 'n1'))
    expect(badSize.status).toBe(400)
  })

  // The reader draws its per-page ink under owner type `pdf-page`, owner id `<docId>-<page>`
  // (apps/web/src/ui/PdfReader.tsx:165). The owner list did not contain it, so every load and every
  // save came back 400 bad_owner and the reader could not draw at all. Pinned through the real
  // route, not a mocked transport, because a mock is what hid it.
  it('accepts the owner type the PDF reader writes under', async () => {
    const readerUrl = 'http://localhost/api/ink/pdf-page/7-1/strokes'
    const readerCtx = ctx('pdf-page', '7-1')
    const save = await S.PUT(
      new Request(readerUrl, {
        method: 'PUT',
        headers: { 'content-type': 'application/json', ...ownerHeaders() },
        body: JSON.stringify({ width: 1000, height: 640, append: [item('r1')] }),
      }),
      readerCtx,
    )
    expect(save.status).toBe(201)
    const load = await S.GET(new Request(readerUrl, { headers: ownerHeaders() }), readerCtx)
    expect(load.status).toBe(200)
    const body = (await load.json()) as { strokes: { id: string }[] }
    expect(body.strokes.map((s) => s.id)).toEqual(['r1'])
  })

  it('undoes and redoes one stroke of the caller', async () => {
    const undo = await S.POST(withBody('POST', { action: 'undo' }), ctx('note', 'n1'))
    expect(await undo.json()).toMatchObject({ ok: true, id: 'c' })
    const afterUndo = (await (await get()).json()) as { strokes: { id: string }[] }
    expect(afterUndo.strokes.map((s) => s.id)).toEqual(['a', 'b'])
    const redo = await S.POST(withBody('POST', { action: 'redo' }), ctx('note', 'n1'))
    expect(await redo.json()).toMatchObject({ id: 'c' })
    const again = await S.POST(withBody('POST', { action: 'redo' }), ctx('note', 'n1'))
    expect(again.status).toBe(404)
  })

  it('removes a stroke by id', async () => {
    const res = await S.PUT(withBody('PUT', { remove: ['a'] }), ctx('note', 'n1'))
    expect(await res.json()).toMatchObject({ removed: 1, strokes: 2 })
  })
})

describe('/api/ink/presets', () => {
  const preset = {
    id: 'mine',
    name: 'Mine',
    tool: 'pen',
    pattern: 'dotted',
    width: 3,
    colorSlots: ['#112233', '#445566'],
    pressure: { enabled: true, floor: 0.5 },
    sort: 0,
  }
  const send = (method: string, body?: unknown) =>
    P[method as 'PUT'](
      new Request('http://localhost/api/ink/presets', {
        method,
        headers: { 'content-type': 'application/json', ...ownerHeaders() },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    )
  const list = async () =>
    (await (
      await P.GET(new Request('http://localhost/api/ink/presets', { headers: ownerHeaders() }))
    ).json()) as { presets: { id: string; colorSlots: string[] }[]; stored: boolean }

  it('starts with the built-in defaults, not stored', async () => {
    const r = await list()
    expect(r.stored).toBe(false)
    expect(r.presets.map((p) => p.id)).toEqual(['default', 'highlighter'])
  })

  it('creates, updates, reorders colors and deletes', async () => {
    expect((await send('PUT', { preset })).status).toBe(201)
    expect(
      (await send('PUT', { preset: { ...preset, colorSlots: ['#445566', '#112233'] } })).status,
    ).toBe(200)
    const r = await list()
    expect(r.stored).toBe(true)
    expect(r.presets[0]!.colorSlots).toEqual(['#445566', '#112233'])
    expect((await send('DELETE', { id: 'mine' })).status).toBe(200)
    expect((await send('DELETE', { id: 'mine' })).status).toBe(404)
  })

  it('refuses an invalid preset', async () => {
    const res = await send('PUT', { preset: { ...preset, width: 500 } })
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ code: 'bad-width' })
  })
})

describe('who may use the ink routes', () => {
  it('answers 401 with no credential on every method and changes nothing', async () => {
    const bare = (method: string) =>
      new Request(url(), {
        method,
        headers: { 'content-type': 'application/json' },
        body: method === 'GET' ? undefined : JSON.stringify({ remove: ['b'], action: 'undo' }),
      })
    expect((await S.GET(bare('GET'), ctx('note', 'n1'))).status).toBe(401)
    expect((await S.PUT(bare('PUT'), ctx('note', 'n1'))).status).toBe(401)
    expect((await S.POST(bare('POST'), ctx('note', 'n1'))).status).toBe(401)
    expect((await P.GET(new Request('http://localhost/api/ink/presets'))).status).toBe(401)
    expect(
      (
        await P.PUT(
          new Request('http://localhost/api/ink/presets', {
            method: 'PUT',
            headers: { 'content-type': 'application/json' },
            body: '{}',
          }),
        )
      ).status,
    ).toBe(401)
    expect(
      (await P.DELETE(new Request('http://localhost/api/ink/presets', { method: 'DELETE' })))
        .status,
    ).toBe(401)
    const loaded = (await (await get()).json()) as { strokes: unknown[] }
    expect(loaded.strokes).toHaveLength(2)
  })

  it('answers 403 for a valid session that belongs to someone other than the owner', async () => {
    const db = await import('@learning-hub/db')
    ownerHeaders()
    const foreign = db.createVerifiedSession({
      actorId: 'someone-else',
      kind: 'browser',
      deviceLabel: 'foreign',
    })
    const headers = {
      cookie: `lh_session=${encodeURIComponent(foreign.token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      'content-type': 'application/json',
    }
    expect((await S.GET(new Request(url(), { headers }), ctx('note', 'n1'))).status).toBe(403)
    expect(
      (await S.PUT(withBody('PUT', { remove: ['b'] }, headers), ctx('note', 'n1'))).status,
    ).toBe(403)
    expect((await P.GET(new Request('http://localhost/api/ink/presets', { headers }))).status).toBe(
      403,
    )
    const loaded = (await (await get()).json()) as { strokes: unknown[] }
    expect(loaded.strokes).toHaveLength(2)
  })

  it('refuses a cross-site write even with the owner cookie', async () => {
    const res = await S.PUT(
      withBody('PUT', { remove: ['b'] }, { ...ownerHeaders(), 'sec-fetch-site': 'cross-site' }),
      ctx('note', 'n1'),
    )
    expect(res.status).toBe(403)
  })
})
