/**
 * The reading history actions on the two handlers this batch touched: extraction that skips what
 * the source already holds, the annotation log, snooze, the 30 day trash with restore, and the
 * exact word position saved through /api/reading/[id] (spec 18.51, 18.75).
 *
 * The handlers call `requirePrincipal` first, so the suite runs as the real paired owner through
 * `ownerAuth` (the cookie is added, the actor stays genuine).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'rhistapi-')), 'db.sqlite')
vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const TEXT =
  'Research shows that spaced practice improves recall by 30 percent over cramming. ' +
  'The key idea is that forgetting follows a curve because memories fade.'

const call = (method: string, body?: unknown, query = '') =>
  new Request(`http://localhost/api/reading/highlights${query}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

async function handlers() {
  return import('@/server/handlers/reading/highlights/route')
}

describe('reading highlights: extraction, log, snooze, trash', () => {
  it('extracts once, then reports what was already saved', async () => {
    const h = await handlers()
    const db = await import('@learning-hub/db')
    const source = db.createSource({ title: 'Spacing', content: TEXT })

    const first = await (
      await h.POST(call('POST', { sourceId: source.id, text: TEXT, max: 8 }))
    ).json()
    expect(first.created).toBe(2)
    expect(first.alreadySaved).toBe(0)
    expect(first.basic).toBe(false)

    const again = await (
      await h.POST(call('POST', { sourceId: source.id, text: TEXT, max: 8 }))
    ).json()
    expect(again.created).toBe(0)
    expect(again.alreadySaved).toBe(2)
  })

  it('reads the change log for one highlight, oldest line first', async () => {
    const h = await handlers()
    const db = await import('@learning-hub/db')
    const source = db.createSource({ title: 'Log', content: 'Some content to hold a highlight.' })
    const created = await (
      await h.POST(call('POST', { sourceId: source.id, manual: { text: 'A passage' } }))
    ).json()
    const id = created.highlight.id as number

    await h.PATCH(call('PATCH', { id, note: 'first note' }))
    await h.PATCH(call('PATCH', { id, note: 'second note' }))

    const res = await h.GET(call('GET', undefined, `?log=${id}`))
    expect(res.status).toBe(200)
    const { log } = (await res.json()) as {
      log: { field: string; before: string | null; after: string | null }[]
    }
    expect(log.map((l) => l.field)).toEqual(['created', 'note', 'note'])
    expect(log[1]).toMatchObject({ before: null, after: 'first note' })
    expect(log[2]).toMatchObject({ before: 'first note', after: 'second note' })

    expect((await h.GET(call('GET', undefined, '?log=abc'))).status).toBe(400)
  })

  it('snoozes for 7, 30 or 90 days and refuses any other length', async () => {
    const h = await handlers()
    const db = await import('@learning-hub/db')
    const source = db.createSource({ title: 'Snooze', content: 'Content for the snooze test.' })
    const made = await (
      await h.POST(call('POST', { sourceId: source.id, manual: { text: 'Later' } }))
    ).json()
    const id = made.highlight.id as number

    const snoozed = await (await h.PATCH(call('PATCH', { id, snoozeDays: 30 }))).json()
    expect(snoozed.highlight.snoozedUntil).toEqual(expect.any(String))
    expect((await h.PATCH(call('PATCH', { id, snoozeDays: 3 }))).status).toBe(400)
    expect((await h.PATCH(call('PATCH', { id: 999999, snoozeDays: 7 }))).status).toBe(404)
  })

  it('deletes into the trash, lists it, and restores once', async () => {
    const h = await handlers()
    const db = await import('@learning-hub/db')
    const source = db.createSource({ title: 'Trash', content: 'Content for the trash test.' })
    const made = await (
      await h.POST(call('POST', { sourceId: source.id, manual: { text: 'Regret me' } }))
    ).json()
    const id = made.highlight.id as number

    const deleted = await h.DELETE(call('DELETE', { id }))
    expect(deleted.status).toBe(200)
    expect((await h.DELETE(call('DELETE', { id }))).status).toBe(404)

    const trash = (await (await h.GET(call('GET', undefined, '?trash=1'))).json()) as {
      trash: { id: number; expiresAt: string }[]
    }
    expect(trash.trash).toHaveLength(1)

    const restored = await (
      await h.POST(call('POST', { restoreTrashId: trash.trash[0]!.id }))
    ).json()
    expect(restored.highlight.text).toBe('Regret me')

    // the entry is consumed, so a second restore of the same id finds nothing
    const twice = await h.POST(call('POST', { restoreTrashId: trash.trash[0]!.id }))
    expect(twice.status).toBe(404)
    const emptied = (await (await h.GET(call('GET', undefined, '?trash=1'))).json()) as {
      trash: unknown[]
    }
    expect(emptied.trash).toEqual([])
  })

  it('saves the exact word position on the source route and hands it back as the next chunk', async () => {
    const idRoute = await import('@/server/handlers/reading/[id]/route')
    const db = await import('@learning-hub/db')
    const words = Array.from({ length: 300 }, (_, i) => `word${i}`).join(' ')
    const source = db.createSource({ title: 'Long', content: words })

    const patched = await idRoute.PATCH(
      new Request(`http://localhost/api/reading/${source.id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ position: 40, positionWord: 120 }),
      }),
      { params: Promise.resolve({ id: String(source.id) }) },
    )
    expect(patched.status).toBe(200)

    const detail = await idRoute.GET(new Request(`http://localhost/api/reading/${source.id}`), {
      params: Promise.resolve({ id: String(source.id) }),
    })
    const body = (await detail.json()) as {
      source: { positionWord: number | null }
      fragment: { fromWord: number; text: string }
    }
    expect(body.source.positionWord).toBe(120)
    expect(body.fragment.fromWord).toBe(120)
    expect(body.fragment.text.startsWith('word120')).toBe(true)
  })
})
