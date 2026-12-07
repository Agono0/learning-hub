/**
 * /api/ink/<owner>/<id>/regions and the region search source against an isolated temp database
 * (spec 18.55, section 6 slice S6-Q; decision recorded in PR #2088). CI only.
 *
 * The migration is run here once, explicitly: it is idempotent, so the suite passes both before and after the
 * orchestra adds 673 to the migration list.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { pdfPageOwnerId } from '@learning-hub/core/ink/page'
import { en as l8A11y } from '../../../packages/core/src/i18n/catalogs/lanes/l8-platform-a11y'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ink-regions-')), 'api.db')

type Route = typeof import('@/server/handlers/ink/[ownerType]/[ownerId]/regions/route')
type Source = typeof import('@/server/ink-regions-source')
let R: Route
let S: Source

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const { inkRegionsMigration } =
    await import('../../../packages/db/src/migrations/673-ink-regions')
  const { createMigrationContext } = await import('../../../packages/db/src/migrations/runner')
  await db.initDb({ path: process.env.LEARNING_HUB_DB })
  inkRegionsMigration.up(createMigrationContext(db.getRawDb()))
  R = await import('@/server/handlers/ink/[ownerType]/[ownerId]/regions/route')
  S = await import('@/server/ink-regions-source')
})

const ctx = (ownerType = 'page', ownerId = 'ink-main') => ({
  params: Promise.resolve({ ownerType, ownerId }),
})
const url = (q = '') => `http://localhost/api/ink/page/ink-main/regions${q}`
const send = (
  method: string,
  body?: unknown,
  q = '',
  headers: Record<string, string> = ownerHeaders(),
) =>
  new Request(url(q), {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
const region = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  label: 'Diagram',
  kind: 'diagram',
  rect: { x: 0.1, y: 0.2, w: 0.3, h: 0.1 },
  text: 'cell membrane',
  ...over,
})
const list = async () =>
  ((await (await R.GET(send('GET'), ctx())).json()) as { regions: { id: string; label: string }[] })
    .regions

describe('/api/ink regions on a page of a PDF (#5116)', () => {
  let mine = 0
  let theirs = 0
  const pdfCtx = (ownerId: string) => ctx('pdf-page', ownerId)
  const pdfSend = (method: string, ownerId: string, body?: unknown, q = '') =>
    new Request(`http://localhost/api/ink/pdf-page/${ownerId}/regions${q}`, {
      method,
      headers: { 'content-type': 'application/json', ...ownerHeaders() },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })

  beforeAll(async () => {
    ownerHeaders()
    const { createSource } = await import('@learning-hub/db/repos/reading')
    mine = createSource({ title: l8A11y['exam.history.profile'], content: 'The page text.' }).id
    // A document in a workspace this session holds no seat in.
    theirs = createSource({ title: 'Elsewhere', content: 'x', workspaceId: 'tenant-x' }).id
  })

  it('saves a region on one page of a document and lists it back', async () => {
    const id = pdfPageOwnerId(mine, 3)
    const put = await R.PUT(pdfSend('PUT', id, { page: 0, region: region('r1') }), pdfCtx(id))
    expect(put.status).toBe(201)
    const got = await R.GET(pdfSend('GET', id, undefined, '?page=0'), pdfCtx(id))
    expect(got.status).toBe(200)
    const body = (await got.json()) as { regions: { id: string }[] }
    expect(body.regions.map((r) => r.id)).toEqual(['r1'])
  })

  it('refuses a page of a document in another workspace, and writes nothing', async () => {
    const id = pdfPageOwnerId(theirs, 1)
    expect((await R.GET(pdfSend('GET', id), pdfCtx(id))).status).toBe(404)
    const put = await R.PUT(pdfSend('PUT', id, { page: 0, region: region('r2') }), pdfCtx(id))
    expect(put.status).toBe(404)
    const regions = await import('@learning-hub/db/repos/ink-regions')
    expect(regions.listRegions('pdf-page', id, 0)).toEqual([])
  })
})

describe('/api/ink regions', () => {
  it('starts empty', async () => {
    expect(await list()).toEqual([])
  })

  it('saves a region, reloads it, and replaces it under its id', async () => {
    const first = await R.PUT(send('PUT', { page: 0, region: region('a') }), ctx())
    expect(first.status).toBe(201)
    expect(((await first.json()) as { region: { label: string } }).region.label).toBe('Diagram')
    const moved = await R.PUT(
      send('PUT', {
        page: 0,
        region: region('a', { label: 'Cell', rect: { x: 0.9, y: 0.2, w: 0.3, h: 0.1 } }),
      }),
      ctx(),
    )
    expect(moved.status).toBe(200)
    const body = (await moved.json()) as { region: { label: string; rect: { x: number } } }
    expect(body.region.label).toBe('Cell')
    expect(body.region.rect.x).toBeCloseTo(0.7, 10)
    expect(await list()).toHaveLength(1)
  })

  it('refuses a blank label and an empty rectangle with the named codes', async () => {
    const blank = await R.PUT(send('PUT', { page: 0, region: region('b', { label: '  ' }) }), ctx())
    expect(blank.status).toBe(400)
    expect(((await blank.json()) as { code: string }).code).toBe('label_required')
    const flat = await R.PUT(
      send('PUT', { page: 0, region: region('b', { rect: { x: 0, y: 0, w: 0, h: 0.5 } }) }),
      ctx(),
    )
    expect(((await flat.json()) as { code: string }).code).toBe('empty_region')
    const kind = await R.PUT(
      send('PUT', { page: 0, region: region('b', { kind: 'sketch' }) }),
      ctx(),
    )
    expect(((await kind.json()) as { code: string }).code).toBe('bad_kind')
    expect(await list()).toHaveLength(1)
  })

  it('deletes with the region returned, and undo restores the same id and label', async () => {
    const del = await R.DELETE(send('DELETE', undefined, '?page=0&id=a'), ctx())
    expect(del.status).toBe(200)
    expect(((await del.json()) as { region: { id: string; label: string } }).region).toMatchObject({
      id: 'a',
      label: 'Cell',
    })
    expect(await list()).toEqual([])
    expect((await R.DELETE(send('DELETE', undefined, '?page=0&id=a'), ctx())).status).toBe(404)
    const back = await R.POST(send('POST', { action: 'restore', id: 'a', page: 0 }), ctx())
    expect(back.status).toBe(200)
    expect(await list()).toMatchObject([{ id: 'a', label: 'Cell' }])
    expect(
      (await R.POST(send('POST', { action: 'restore', id: 'a', page: 0 }), ctx())).status,
    ).toBe(404)
  })

  it('answers 401 with no credential on every method and changes nothing', async () => {
    const bare = (method: string) =>
      new Request(url('?page=0&id=a'), {
        method,
        headers: { 'content-type': 'application/json' },
        body: method === 'GET' || method === 'DELETE' ? undefined : '{}',
      })
    expect((await R.GET(bare('GET'), ctx())).status).toBe(401)
    expect((await R.PUT(bare('PUT'), ctx())).status).toBe(401)
    expect((await R.DELETE(bare('DELETE'), ctx())).status).toBe(401)
    expect((await R.POST(bare('POST'), ctx())).status).toBe(401)
    expect(await list()).toHaveLength(1)
  })

  it('rejects an owner type or id it does not know', async () => {
    expect((await R.GET(send('GET'), ctx('nope', 'x'))).status).toBe(400)
    expect((await R.GET(send('GET'), ctx('page', 'a b'))).status).toBe(400)
  })
})

describe('region labels in library search (ZNE-003)', () => {
  it('is a valid provider and returns the label with its text for kinds that read it', async () => {
    const { validateProvider } = await import('@learning-hub/core/search/source-hook')
    expect(validateProvider(S.inkRegionsSourceProvider, [])).toEqual({ ok: true })
    // `collect` is the whole live set - `listAllRegions()` - so the regions this file saves above are
    // rows too. The case is about the one region it made, not about the file being the only writer.
    const rows = S.inkRegionsSourceProvider.collect()
    const row = rows.find((r) => r.href === '/ink?region=a')
    expect(row).toMatchObject({ title: 'Cell', page: 0, text: 'Cell\ncell membrane' })
  })

  it('is found by the unified search, registered at start-up, through the library route', async () => {
    const { searchSources } = await import('@/server/search-sources')
    expect(searchSources.providers().map((p) => p.id)).toContain('ink-regions')
    const lib = await import('@/server/handlers/search/library/route')
    const res = await lib.GET(
      new Request('http://localhost/api/search/library?q=cell&kind=ext:ink-regions', {
        headers: ownerHeaders(),
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { groups: { kind: string; hits: { title: string }[] }[] }
    expect(body.groups[0]?.kind).toBe('ext:ink-regions')
    expect(body.groups[0]?.hits[0]?.title).toBe('Cell')
  })
})
