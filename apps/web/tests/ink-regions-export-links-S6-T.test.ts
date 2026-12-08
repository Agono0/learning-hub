/**
 * /api/ink/<owner>/<id>/regions: PNG picture plans (ZNE-004) and note links (ZNE-005), section 6 slice S6-T.
 * Decision recorded in PR #2088: implement region marking per the zones note. CI only.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { encodeStroke } from '@learning-hub/core/ink/index'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ink-regions-t-')), 'api.db')

type Route = typeof import('@/server/handlers/ink/[ownerType]/[ownerId]/regions/route')
let R: Route
let noteId = ''

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const { inkRegionsMigration } =
    await import('../../../packages/db/src/migrations/673-ink-regions')
  const { createMigrationContext } = await import('../../../packages/db/src/migrations/runner')
  await db.initDb({ path: process.env.LEARNING_HUB_DB })
  inkRegionsMigration.up(createMigrationContext(db.getRawDb()))
  noteId = String(db.createNote({ workspaceId: null }, { title: 'Membrane' }).note.id)
  db.inkRepo.savePageChecked({
    ownerType: 'page',
    ownerId: 'ink-main',
    pageNo: 0,
    width: 1000,
    height: 640,
    authorId: 'u1',
    append: [
      {
        id: 's1',
        payload: encodeStroke({
          id: 's1',
          kind: 'pen',
          color: '#112233',
          width: 3,
          points: [
            { x: 150, y: 200, p: 0.5, t: 0 },
            { x: 200, y: 230, p: 0.5, t: 8 },
          ],
        }),
      },
    ],
  })
  R = await import('@/server/handlers/ink/[ownerType]/[ownerId]/regions/route')
})

const ctx = () => ({ params: Promise.resolve({ ownerType: 'page', ownerId: 'ink-main' }) })
const req = (method: string, body?: unknown, q = '') =>
  new Request(`http://localhost/api/ink/page/ink-main/regions${q}`, {
    method,
    headers: { 'content-type': 'application/json', ...ownerHeaders() },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
const put = (id: string, label: string, rect = { x: 0.1, y: 0.2, w: 0.3, h: 0.3 }) =>
  R.PUT(req('PUT', { page: 0, region: { id, label, kind: 'diagram', rect } }), ctx())

describe('region pictures (ZNE-004)', () => {
  it('plans one picture per region in reading order, and one region by id', async () => {
    await put('low', 'Lower', { x: 0.1, y: 0.7, w: 0.2, h: 0.2 })
    await put('top', 'Upper')
    const all = (await (await R.GET(req('GET', undefined, '?page=0&export=1'), ctx())).json()) as {
      images: { id: string; filename: string; alt: string; svg: string; width: number }[]
      skipped: string[]
    }
    expect(all.images.map((i) => i.id)).toEqual(['top', 'low'])
    expect(all.images[0]!.filename).toBe('region-01-Upper.png')
    expect(all.images[0]!.alt).toBe('Upper on page 1')
    expect(all.images[0]!.svg).toContain('#112233')
    const one = (await (
      await R.GET(req('GET', undefined, '?page=0&export=1&id=low'), ctx())
    ).json()) as { images: { filename: string }[] }
    expect(one.images).toHaveLength(1)
    expect(one.images[0]!.filename).toBe('region-02-Lower.png')
  })

  it('answers 404 for a region that is not there and requires ink.read', async () => {
    expect((await R.GET(req('GET', undefined, '?export=1&id=nope'), ctx())).status).toBe(404)
    const anon = new Request('http://localhost/api/ink/page/ink-main/regions?export=1')
    await expect(
      Promise.resolve(R.GET(anon, ctx())).then((r) => r.status),
    ).resolves.toBeGreaterThanOrEqual(401)
  })
})

describe('note links (ZNE-005)', () => {
  const post = (action: string, id: string, note: string) =>
    R.POST(req('POST', { action, id, noteId: note, page: 0 }), ctx())

  it('links a region to a note, lists it from the note side, and unlinks', async () => {
    const linked = await post('link', 'top', noteId)
    expect(linked.status).toBe(200)
    expect(((await linked.json()) as { region: { noteIds: string[] } }).region.noteIds).toEqual([
      noteId,
    ])
    const side = (await (await R.GET(req('GET', undefined, `?note=${noteId}`), ctx())).json()) as {
      regions: { id: string }[]
    }
    expect(side.regions.map((r) => r.id)).toEqual(['top'])
    const gone = await post('unlink', 'top', noteId)
    expect(((await gone.json()) as { region: { noteIds: string[] } }).region.noteIds).toEqual([])
  })

  it('refuses a missing note, a bad id and an unknown region with named codes', async () => {
    const missing = await post('link', 'top', '987654')
    expect(missing.status).toBe(404)
    expect(((await missing.json()) as { code: string }).code).toBe('note_not_found')
    const bad = await post('link', 'top', 'abc')
    expect(bad.status).toBe(400)
    expect(((await bad.json()) as { code: string }).code).toBe('bad_note_id')
    expect((await post('link', 'nope', noteId)).status).toBe(404)
    expect((await R.GET(req('GET', undefined, '?note=abc'), ctx())).status).toBe(400)
  })

  it('a note deleted after linking is gone from the region on the next read', async () => {
    const db = await import('@learning-hub/db')
    await post('link', 'low', noteId)
    db.deleteNote({ workspaceId: null }, Number(noteId))
    const list = (await (await R.GET(req('GET', undefined, '?page=0'), ctx())).json()) as {
      regions: { id: string; noteIds: string[] }[]
    }
    expect(list.regions.find((r) => r.id === 'low')!.noteIds).toEqual([])
  })
})

describe('deleting a note prunes its region links (ZNE-005 rule 2, S6-W)', () => {
  it('drops the link at delete time, on the notes route', async () => {
    const db = await import('@learning-hub/db')
    const N = await import('@/server/handlers/notes/[id]/route')
    const doomed = String(db.createNote({ workspaceId: null }, { title: 'Doomed' }).note.id)
    await put('del-1', 'Linked region')
    const link = await R.POST(
      req('POST', { action: 'link', id: 'del-1', noteId: doomed, page: 0 }),
      ctx(),
    )
    expect(link.status).toBe(200)
    expect(db.inkRegionsRepo.listRegionsForNote(doomed)).toHaveLength(1)
    const res = await N.DELETE(
      new Request(`http://localhost/api/notes/${doomed}`, {
        method: 'DELETE',
        headers: ownerHeaders(),
      }),
      { params: Promise.resolve({ id: doomed }) },
    )
    expect(res.status).toBe(200)
    expect(db.inkRegionsRepo.listRegionsForNote(doomed)).toHaveLength(0)
    const mine = db.inkRegionsRepo.listRegions('page', 'ink-main', 0).find((r) => r.id === 'del-1')
    expect(mine?.noteIds).toEqual([])
  })
})
