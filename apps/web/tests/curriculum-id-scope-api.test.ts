/**
 * A course or track id in the path names a row in the caller's workspace, or it names nothing (#6433).
 *
 * Both routes checked a capability and then trusted the id. `courses.staff` says what a caller may
 * do, not whose course it is, so a principal holding it in one workspace could rewrite another
 * workspace's course slug - the address learners hold links to - and read another workspace's track
 * order with a bare `content.read`.
 *
 * The caller here is the install owner, whose own workspace is `local`, so the rows in
 * `ws-somebody-else` are refused as another workspace's and the `local` rows are the control.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { getDb } from '@learning-hub/db'
import { courses, tracks } from '@learning-hub/db/schema/04-curriculum'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-curriculum-scope-')), 'c.db')

const OTHER = 'ws-somebody-else'
const LOCAL = 'local'

let owner: TestOwner
let foreignCourse: number
let localCourse: number
let foreignTrack: number
let localTrack: number

beforeAll(async () => {
  owner = await makeTestOwner()
  const db = getDb()
  const seed = (workspaceId: string, title: string) => {
    const [track] = db.insert(tracks).values({ workspaceId, title }).returning().all()
    const [course] = db
      .insert(courses)
      .values({ trackId: track!.id, title, workspaceId })
      .returning()
      .all()
    return { track: track!.id, course: course!.id }
  }
  const theirs = seed(OTHER, 'Theirs')
  const ours = seed(LOCAL, 'Ours')
  foreignCourse = theirs.course
  foreignTrack = theirs.track
  localCourse = ours.course
  localTrack = ours.track
})

const patchSlug = (id: number, slug: string) => ({
  req: owner.request(`/api/curriculum/courses/${id}/slug`, { method: 'PATCH', json: { slug } }),
  ctx: { params: Promise.resolve({ id: String(id) }) },
})

describe('PATCH /api/curriculum/courses/[id]/slug', () => {
  it('refuses a course in another workspace', async () => {
    const H = await import('@/server/handlers/curriculum/courses/[id]/slug/route')
    const { req, ctx } = patchSlug(foreignCourse, 'their-new-slug')
    const res = await H.PATCH(req, ctx)
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string }
    expect(body.code ?? '').toBe('course_not_in_workspace')
  })

  it('changes the slug of the caller own course, which is the control', async () => {
    const H = await import('@/server/handlers/curriculum/courses/[id]/slug/route')
    const { req, ctx } = patchSlug(localCourse, 'our-new-slug')
    const res = await H.PATCH(req, ctx)
    expect(res.status).toBe(200)
  })
})

describe('GET /api/curriculum/tracks/[id]/order', () => {
  it('refuses a track in another workspace', async () => {
    const H = await import('@/server/handlers/curriculum/tracks/[id]/order/route')
    const res = await H.GET(
      owner.request(`/api/curriculum/tracks/${foreignTrack}/order`),
      { params: Promise.resolve({ id: String(foreignTrack) }) },
    )
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string }
    expect(body.code ?? '').toBe('track_not_in_workspace')
  })

  it('reads the caller own track order, which is the control', async () => {
    const H = await import('@/server/handlers/curriculum/tracks/[id]/order/route')
    const res = await H.GET(owner.request(`/api/curriculum/tracks/${localTrack}/order`), {
      params: Promise.resolve({ id: String(localTrack) }),
    })
    expect(res.status).toBe(200)
  })
})
