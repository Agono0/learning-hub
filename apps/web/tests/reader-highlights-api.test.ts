/** /api/reader/highlights against an isolated temp database (spec 18/03 ANN-001, ANN-002). CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders, type TestOwner, makeTestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-hl-')), 'api.db')

const block = 'Reading is a conversation. Reading is a conversation with a book.'

type Route = typeof import('@/server/handlers/reader/highlights/route')
let R: Route
/** A real source row: the route checks the caller's seat in the source's workspace first. */
let sourceId = 0
let owner: TestOwner
let foreignKey = ''
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  R = await import('@/server/handlers/reader/highlights/route')
  ownerHeaders()
  dbm = await import('@learning-hub/db')
  owner = await makeTestOwner()
  sourceId = dbm.createSource({ title: 'Reading', content: block }).id
  const workspaceId = dbm.createWorkspace({
    name: 'Highlights elsewhere',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  foreignKey = dbm.apiKeysRepo.createApiKey({
    workspaceId,
    principalId: owner.actorId,
    label: 'highlights workspace regression',
    scopes: ['page:read', 'page:write'],
  }).value
})

const url = (q = '') => `http://localhost/api/reader/highlights${q}`
const body = (method: string, json: unknown, headers: Record<string, string> = ownerHeaders()) =>
  new Request(url(), {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(json),
  })
const create = (key: string, start: number, end: number, extra: Record<string, unknown> = {}) => ({
  key,
  sourceId,
  blockPath: 'p1',
  blockText: block,
  start,
  end,
  ...extra,
})
const list = (q = `?sourceId=${sourceId}`) =>
  R.GET(new Request(url(q), { headers: ownerHeaders() }))
const foreignHeaders = () => owner.bearer(foreignKey)
const foreignList = (q = `?sourceId=${sourceId}`) =>
  R.GET(new Request(url(q), { headers: foreignHeaders() }))
const readList = async (q = `?sourceId=${sourceId}`) =>
  (await (await list(q)).json()) as {
    highlights: { key: string; quote: string; note: string | null; color: string }[]
  }

describe('owner gate', () => {
  it('401s every method without credentials', async () => {
    expect((await R.GET(new Request(url('?sourceId=7')))).status).toBe(401)
    expect((await R.POST(body('POST', create('h1', 0, 7), {}))).status).toBe(401)
    expect((await R.PATCH(body('PATCH', { key: 'h1' }, {}))).status).toBe(401)
    expect((await R.DELETE(body('DELETE', { key: 'h1' }, {}))).status).toBe(401)
  })

  it('403s a cross-site write', async () => {
    const res = await R.POST(
      body('POST', create('h1', 0, 7), { ...ownerHeaders(), 'sec-fetch-site': 'cross-site' }),
    )
    expect(res.status).toBe(403)
  })

  it('400s a missing or malformed sourceId', async () => {
    expect((await list('')).status).toBe(400)
    expect((await list('?sourceId=abc')).status).toBe(400)
    expect((await list('?sourceId=-2')).status).toBe(400)
  })
})

describe('highlights remain bound to the source workspace', () => {
  it('hides local highlights from a key pinned to another workspace', async () => {
    const ownerHighlight = await R.POST(body('POST', create('owner-scope', 0, 7)))
    expect(ownerHighlight.status).toBe(201)
    const res = await foreignList()
    expect(res.status).toBe(404)
    expect(((await res.json()) as { code?: string }).code).toBe('not_found')
    expect(await R.DELETE(body('DELETE', { key: 'owner-scope' }))).toMatchObject({ status: 200 })
  })

  it('refuses creation against a source outside the key workspace', async () => {
    const res = await R.POST(body('POST', create('foreign-create', 0, 7), foreignHeaders()))
    expect(res.status).toBe(404)
    expect(((await res.json()) as { code?: string }).code).toBe('not_found')
  })

  it('refuses updates and deletion by key without changing the local highlight', async () => {
    const created = await R.POST(body('POST', create('scope-check', 0, 7)))
    expect(created.status).toBe(201)

    const patch = await R.PATCH(
      body('PATCH', { key: 'scope-check', color: 'blue', note: 'changed' }, foreignHeaders()),
    )
    expect(patch.status).toBe(404)
    expect(((await patch.json()) as { code?: string }).code).toBe('not_found')

    // A key cannot hold `content.delete` at all - no scope carries it - so the key's refusal here is
    // its own missing capability, not the row's answer. That is not an existence leak: it says
    // nothing about whether the source exists.
    const deletion = await R.DELETE(body('DELETE', { key: 'scope-check' }, foreignHeaders()))
    expect(deletion.status).toBe(403)
    expect(((await deletion.json()) as { code?: string }).code).toBe('capability_missing')

    const ownerView = await readList()
    expect(ownerView.highlights.find((item) => item.key === 'scope-check')).toMatchObject({
      color: 'yellow',
      note: null,
    })
  })
})

describe('highlights', () => {
  // The block gets a source of its own, created once: its cases build on each other in order (the
  // merge case extends the highlight the create case made), and the earlier block's highlight in the
  // shared source used to land in the list and in the merge target.
  beforeAll(() => {
    sourceId = dbm.createSource({ title: 'Reading', content: block }).id
  })

  it('creates one and lists it back', async () => {
    const res = await R.POST(body('POST', create('h1', 0, 7, { note: 'first' })))
    expect(res.status).toBe(201)
    const created = (await res.json()) as { highlight: { quote: string; note: string } }
    expect(created.highlight.quote).toBe('Reading')
    expect(created.highlight.note).toBe('first')
    const { highlights } = await readList()
    expect(highlights.map((h) => h.key)).toEqual(['h1'])
  })

  it('refuses a selection under three characters with a reason', async () => {
    const res = await R.POST(body('POST', create('h2', 0, 2)))
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error: string }).error).toBe('too-short')
  })

  it('refuses rectangles it cannot place on the page', async () => {
    const res = await R.POST(
      body('POST', create('h3', 0, 7, { rects: [{ x: 0.9, y: 0, w: 0.4, h: 0.1 }] })),
    )
    expect(res.status).toBe(400)
    expect(((await res.json()) as { code: string }).code).toBe('bad_rects')
  })

  it('answers 200 for a repeated key instead of creating a second row', async () => {
    const res = await R.POST(body('POST', create('h1', 0, 7)))
    expect(res.status).toBe(200)
    expect(((await res.json()) as { created: boolean }).created).toBe(false)
    expect((await readList()).highlights).toHaveLength(1)
  })

  it('merges an overlapping highlight and keeps both notes', async () => {
    const res = await R.POST(body('POST', create('h4', 5, 20, { note: 'second', color: 'green' })))
    expect(res.status).toBe(200)
    const out = (await res.json()) as { highlight: { key: string; quote: string; note: string } }
    expect(out.highlight.key).toBe('h1')
    expect(out.highlight.quote).toBe(block.slice(0, 20))
    expect(out.highlight.note).toBe('first\nsecond')
    expect((await readList()).highlights).toHaveLength(1)
  })

  it('changes the color and note, and 404s an unknown key', async () => {
    const res = await R.PATCH(body('PATCH', { key: 'h1', color: 'blue', note: null }))
    expect(res.status).toBe(200)
    const out = (await res.json()) as { highlight: { color: string; note: string | null } }
    expect(out.highlight.color).toBe('blue')
    expect(out.highlight.note).toBeNull()
    expect((await R.PATCH(body('PATCH', { key: 'nope', color: 'pink' }))).status).toBe(404)
  })

  it('removes once, then 404s', async () => {
    expect((await R.DELETE(body('DELETE', { key: 'h1' }))).status).toBe(200)
    expect((await readList()).highlights).toHaveLength(0)
    expect((await R.DELETE(body('DELETE', { key: 'h1' }))).status).toBe(404)
  })
})
