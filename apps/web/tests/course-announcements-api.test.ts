/** /api/curriculum/announcements through the handler, with the real owner session (LMS-192). */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ann-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/curriculum/announcements/route')
let courseId = 0
let emptyId = 0
let announcementId = 0
const post = (body: Record<string, unknown>) =>
  new Request('http://x/api/curriculum/announcements', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const get = (id: number) => new Request(`http://x/api/curriculum/announcements?courseId=${id}`)

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Art' }).returning().all()[0]!
  const make = (title: string) =>
    client.insert(db.courses).values({ trackId: track.id, title }).returning().all()[0]!.id
  courseId = make('Drawing')
  emptyId = make('Empty')
  for (const [userId, state] of [
    ['a', 'active'],
    ['b', 'active'],
    ['c', 'active'],
    ['d', 'left'],
  ] as const) {
    client.insert(db.enrollments).values({ courseId, userId, state }).run()
  }
  R = await import('../src/server/handlers/curriculum/announcements/route')
})

describe('announcements API', () => {
  it('posts to the three enrolled and not the one who left', async () => {
    const res = await R.POST(post({ action: 'post', courseId, title: 'Room', body: 'B2' }))
    expect(res.status).toBe(200)
    const out = (await res.json()) as { announcement: { id: number; recipients: number } }
    expect(out.announcement.recipients).toBe(3)
    announcementId = out.announcement.id
  })

  it('states the recipient count to staff and lists the announcement', async () => {
    const out = (await (await R.GET(get(courseId))).json()) as {
      staff: boolean
      recipients: number
      announcements: { title: string }[]
    }
    expect(out.staff).toBe(true)
    expect(out.recipients).toBe(3)
    expect(out.announcements.map((a) => a.title)).toEqual(['Room'])
  })

  it('refuses a course with nobody enrolled, naming the count', async () => {
    const res = await R.POST(post({ action: 'post', courseId: emptyId, title: 'x', body: 'y' }))
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: string }).error).toBe('no_recipients')
  })

  it('refuses a body that is too long with 400', async () => {
    const res = await R.POST(post({ action: 'post', courseId, title: 'x', body: 'y'.repeat(501) }))
    expect(res.status).toBe(400)
  })

  it('refuses a request with no credential', async () => {
    const orig = (await vi.importActual('@/lib/auth')) as typeof import('@/lib/auth')
    let status: number | undefined
    try {
      orig.requirePrincipal(new Request('http://x/api/curriculum/announcements'))
    } catch (e) {
      status = (e as { status?: number }).status
    }
    expect(status).toBe(401)
  })

  it('withdraws one, and a second withdraw is 404', async () => {
    expect((await R.POST(post({ action: 'withdraw', id: announcementId }))).status).toBe(200)
    const out = (await (await R.GET(get(courseId))).json()) as { announcements: unknown[] }
    expect(out.announcements).toEqual([])
    expect((await R.POST(post({ action: 'withdraw', id: announcementId }))).status).toBe(404)
  })
})
