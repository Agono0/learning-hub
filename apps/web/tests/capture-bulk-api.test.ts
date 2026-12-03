/**
 * POST /api/capture/items/bulk (spec 17.14, ITG-006).
 *
 * What the batch must get right: the actions that change what a person can get back, the ids it touched,
 * and the refusals — an empty selection, an over-cap batch, accept, and a deferral with no date.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capture-bulk-')), 'test.db')

let db: typeof import('@learning-hub/db')
let bulk: typeof import('../src/server/handlers/capture/items/bulk/route')
let list: typeof import('../src/server/handlers/capture/items/route')

beforeAll(async () => {
  db = await import('@learning-hub/db')
  bulk = await import('../src/server/handlers/capture/items/bulk/route')
  list = await import('../src/server/handlers/capture/items/route')
})

const post = (body: unknown) =>
  bulk.POST(
    new Request('http://localhost/api/capture/items/bulk', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

describe('capture bulk triage API', () => {
  it('discards several captures and reports the ids it touched', async () => {
    const a = db.createQuickCapture({ text: 'bulk discard one' })
    const b = db.createQuickCapture({ text: 'bulk discard two' })
    const res = await post({ ids: [a.id, b.id], action: 'discard', today: '2026-12-02' })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { applied: number[]; failed: unknown[] }
    expect(body.applied.sort((x, y) => x - y)).toEqual([a.id, b.id].sort((x, y) => x - y))
    expect(body.failed).toEqual([])
    const discarded = (await (
      await list.GET(new Request('http://localhost/api/capture/items?state=discarded'))
    ).json()) as {
      items: { id: number }[]
    }
    expect(discarded.items.map((i) => i.id)).toEqual(expect.arrayContaining([a.id, b.id]))
  })

  it('defers a batch to the date it was given', async () => {
    const c = db.createQuickCapture({ text: 'bulk defer' })
    const res = await post({
      ids: [c.id],
      action: 'defer',
      date: '2026-12-03',
      today: '2026-12-02',
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { applied: number[] }
    expect(body.applied).toEqual([c.id])
    const deferred = (await (
      await list.GET(
        new Request('http://localhost/api/capture/items?state=deferred&today=2026-12-02'),
      )
    ).json()) as {
      items: { id: number; deferredUntil: string | null }[]
    }
    expect(deferred.items.find((i) => i.id === c.id)?.deferredUntil).toBe('2026-12-03')
  })

  it('applies the ids it can and names the ones it could not', async () => {
    const ok = db.createQuickCapture({ text: 'bulk mixed ok' })
    const res = await post({ ids: [ok.id, 999999], action: 'discard', today: '2026-12-02' })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { applied: number[]; failed: { id: number }[] }
    expect(body.applied).toEqual([ok.id])
    expect(body.failed.map((f) => f.id)).toEqual([999999])
  })

  it('refuses an empty selection, a batch over the cap, accept, and a deferral with no date', async () => {
    expect((await post({ ids: [], action: 'discard' })).status).toBe(400)
    const many = Array.from({ length: 101 }, (_, i) => i + 1)
    expect((await post({ ids: many, action: 'discard' })).status).toBe(400)
    expect((await post({ ids: [1], action: 'accept' })).status).toBe(400)
    expect((await post({ ids: [1], action: 'defer' })).status).toBe(400)
  })
})
