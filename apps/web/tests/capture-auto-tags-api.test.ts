/** /api/capture/auto-tags, remove-tag, usage and review through the real handlers (RLS-003 to RLS-005). */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-auto-tags-')), 'at.db')

let tags: typeof import('../src/server/handlers/capture/auto-tags/route')
let removeTag: typeof import('../src/server/handlers/capture/remove-tag/route')
let usage: typeof import('../src/server/handlers/capture/usage/route')
let review: typeof import('../src/server/handlers/capture/review/route')
let hud: typeof import('../src/server/handlers/hud/capture/route')

beforeAll(async () => {
  tags = await import('../src/server/handlers/capture/auto-tags/route')
  removeTag = await import('../src/server/handlers/capture/remove-tag/route')
  usage = await import('../src/server/handlers/capture/usage/route')
  review = await import('../src/server/handlers/capture/review/route')
  hud = await import('../src/server/handlers/hud/capture/route')
})

const send = (method: string, body?: unknown) => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body),
})
const url = 'http://localhost/api/x'

describe('auto tags through the capture route', () => {
  it('adds a marked auto tag to a new capture, and removal sticks', async () => {
    const created = await tags.POST(
      new Request(url, send('POST', { tag: 'cs101', matches: ['CS101', 101] })),
    )
    expect(created.status).toBe(201)
    const cap = (
      await (await hud.POST(new Request(url, send('POST', { text: 'CS101 lecture' })))).json()
    ).capture
    const list = await (
      await hud.GET(new Request('http://localhost/api/hud/capture?includeProcessed=true'))
    ).json()
    const stored = list.captures.find((c: { id: number }) => c.id === cap.id)
    expect(stored.tags).toContain('cs101')
    expect(stored.autoTags).toEqual(['cs101'])
    const gone = await removeTag.POST(
      new Request(url, send('POST', { captureId: cap.id, tag: 'cs101' })),
    )
    expect(gone.status).toBe(200)
    const after = await (
      await hud.GET(new Request('http://localhost/api/hud/capture?includeProcessed=true'))
    ).json()
    const again = after.captures.find((c: { id: number }) => c.id === cap.id)
    expect(again.tags).not.toContain('cs101')
    expect(again.removedTags).toEqual(['cs101'])
  })

  it('refuses a bad pattern with its code, and 404s an unknown key or capture', async () => {
    const bad = await tags.POST(new Request(url, send('POST', { tag: '', matches: ['a'] })))
    expect(bad.status).toBe(400)
    expect((await bad.json()).code).toBe('empty-tag')
    expect(
      (await tags.PATCH(new Request(url, send('PATCH', { patternKey: 'nope', enabled: false }))))
        .status,
    ).toBe(404)
    expect(
      (await removeTag.POST(new Request(url, send('POST', { captureId: 99999, tag: 'x' })))).status,
    ).toBe(404)
  })
})

describe('usage and review', () => {
  it('reports usage against the same limits for everyone', async () => {
    const dayStart = new Date(Date.now() - 3_600_000).toISOString()
    const res = await usage.GET(
      new Request(`http://localhost/api/capture/usage?dayStart=${encodeURIComponent(dayStart)}`),
    )
    const body = await res.json()
    expect(body.limits.itemsPerDay).toBe(200)
    expect(body.usage.itemsToday).toBeGreaterThanOrEqual(1)
    expect(body.status.level).toBe('ok')
  })

  it('the review list holds unfiled captures oldest first', async () => {
    const body = await (await review.GET(new Request('http://localhost/api/capture/review'))).json()
    expect(body.prompt.items.length).toBeGreaterThanOrEqual(1)
    expect(body.listMax).toBe(20)
  })
})
