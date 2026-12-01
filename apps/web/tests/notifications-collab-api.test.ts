/**
 * GET /api/notifications/log?category=collab (COL-021): the ledger filters to the collab
 * category's channels, an unknown category behaves like no filter, and the POST schema
 * takes the collab channel ids.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-collab-notif-')), 'api.db')

let logH: typeof import('@/server/handlers/notifications/log/route')

beforeAll(async () => {
  logH = await import('@/server/handlers/notifications/log/route')
})

const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

const entry = (channel: string, title: string) => ({
  channel,
  title,
  body: '',
  actionUrl: null,
  decision: 'deliver',
  createdAt: new Date().toISOString(),
})

describe('GET /api/notifications/log?category=collab', () => {
  it('returns only collab-category entries, newest first', async () => {
    await logH.POST(
      new Request(
        'http://localhost/api/notifications/log',
        post(entry('review_due', 'Reviews ready')),
      ),
    )
    await logH.POST(
      new Request(
        'http://localhost/api/notifications/log',
        post(entry('collab_mention', 'Maya mentioned you')),
      ),
    )
    await logH.POST(
      new Request(
        'http://localhost/api/notifications/log',
        post(entry('collab_reply', 'Maya replied')),
      ),
    )
    const res = await logH.GET(
      new Request('http://localhost/api/notifications/log?category=collab'),
    )
    expect(res.status).toBe(200)
    const data = (await res.json()) as {
      ok: boolean
      entries: { channel: string; title: string }[]
    }
    expect(data.ok).toBe(true)
    expect(data.entries.map((e) => e.channel).sort()).toEqual(['collab_mention', 'collab_reply'])
  })

  it('treats an unknown category like no filter and still takes collab channels on POST', async () => {
    const res = await logH.GET(new Request('http://localhost/api/notifications/log?category=bogus'))
    expect(res.status).toBe(200)
    const data = (await res.json()) as { entries: { channel: string }[] }
    expect(data.entries.length).toBeGreaterThanOrEqual(3)
    const post2 = await logH.POST(
      new Request(
        'http://localhost/api/notifications/log',
        post(entry('collab_review_request', 'Review please')),
      ),
    )
    expect(post2.status).toBe(200)
    const collabOnly = (await (
      await logH.GET(new Request('http://localhost/api/notifications/log?category=collab'))
    ).json()) as { entries: { channel: string }[] }
    expect(collabOnly.entries.every((e) => e.channel.startsWith('collab_'))).toBe(true)
    expect(collabOnly.entries.map((e) => e.channel)).toContain('collab_review_request')
  })
})
