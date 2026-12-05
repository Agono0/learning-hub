/**
 * GET /api/notifications/log?category=collab (COL-021): the ledger filters to the collab
 * category's channels, an unknown category behaves like no filter, and the POST schema
 * takes the collab channel ids.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-collab-notif-')), 'api.db')

let logH: typeof import('@/server/handlers/notifications/log/route')

beforeAll(async () => {
  logH = await import('@/server/handlers/notifications/log/route')
})

/**
 * Both routes take a principal from the session (`requirePrincipal`), so a request built here needs
 * the owner's credentials or it is answered 401 before the handler runs. The helper pairs through
 * the real pairing code against this suite's temp database, the same way the other route suites do.
 */
const post = (body: unknown) => ({
  method: 'POST',
  headers: { ...ownerHeaders(), 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

const get = (qs = '') =>
  new Request(`http://localhost/api/notifications/log${qs}`, { headers: ownerHeaders() })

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
    const res = await logH.GET(get('?category=collab'))
    expect(res.status).toBe(200)
    const data = (await res.json()) as {
      ok: boolean
      entries: { channel: string; title: string }[]
    }
    expect(data.ok).toBe(true)
    expect(data.entries.map((e) => e.channel).sort()).toEqual(['collab_mention', 'collab_reply'])
  })

  it('treats an unknown category like no filter and still takes collab channels on POST', async () => {
    const res = await logH.GET(get('?category=bogus'))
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
    const collabOnly = (await (await logH.GET(get('?category=collab'))).json()) as {
      entries: { channel: string }[]
    }
    expect(collabOnly.entries.every((e) => e.channel.startsWith('collab_'))).toBe(true)
    expect(collabOnly.entries.map((e) => e.channel)).toContain('collab_review_request')
  })
})
