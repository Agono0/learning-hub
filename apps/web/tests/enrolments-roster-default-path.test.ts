/**
 * /api/curriculum/enrolments: the roster goes to a caller who may see the roster, on both paths.
 *
 * `roster=1` refused a caller who is not course staff while the default path returned the same
 * `listCourseEnrolments` list to anyone holding `content.read`. A page-scoped read key reaches
 * `content.read` (`page:read` in the scope table), so the default question answered it every
 * course's roster while the explicit roster question refused it.
 *
 * Both paths now ask the role derived from the verified principal. Every request here is real: a
 * real key row, the real `resolvePrincipal`, the real handler.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-roster-default-')), 'r.db')

type Handler = { GET?: (req: Request) => Promise<Response> }

let owner: TestOwner
let pageKey = ''
let courseId = 0

const asKey = (path: string) =>
  new Request(new URL(path, 'http://localhost:3000'), {
    method: 'GET',
    headers: { ...owner.bearer(pageKey), 'sec-fetch-site': 'same-origin' },
  })

beforeAll(async () => {
  owner = await makeTestOwner()
  const db = await import('@learning-hub/db')
  const workspaces = (await import('@/server/handlers/workspaces/route')) as {
    POST: (req: Request) => Promise<Response>
  }
  const created = (await (
    await workspaces.POST(
      owner.request('/api/workspaces', {
        method: 'POST',
        json: {
          action: 'create-tenant',
          name: 'Roster key',
          slug: 'roster-key',
          creatorId: owner.actorId,
          creatorEmail: 'owner@example.com',
          creatorLanguage: 'en',
        },
      }),
    )
  ).json()) as { workspaceId: string }
  pageKey = db.apiKeysRepo.createApiKey({
    workspaceId: created.workspaceId,
    principalId: owner.actorId,
    label: 'page reader',
    scopes: ['page:read'],
  }).value
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Art' }).returning().all()[0]!
  courseId = client
    .insert(db.courses)
    .values({ trackId: track.id, title: 'Drawing', language: 'en' })
    .returning()
    .all()[0]!.id
  client.insert(db.enrollments).values({ courseId, userId: owner.actorId, state: 'active' }).run()
})

describe('the enrolment view and the roster', () => {
  it('answers a page:read key the view without the roster', async () => {
    const { GET } = (await import('../src/server/handlers/curriculum/enrolments/route')) as Handler
    const res = await GET!(asKey(`/api/curriculum/enrolments?courseId=${courseId}`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; view?: unknown; learners?: unknown }
    expect(body.ok).toBe(true)
    expect(body.view).toBeTruthy()
    expect(body.learners ?? null).toBeNull()
  })

  it('still refuses that key the roster question', async () => {
    const { GET } = (await import('../src/server/handlers/curriculum/enrolments/route')) as Handler
    const res = await GET!(asKey(`/api/curriculum/enrolments?courseId=${courseId}&roster=1`))
    expect(res.status).toBe(403)
    const body = (await res.json()) as { error?: string }
    expect(body.error).toBe('Only course staff can do that')
  })

  it('answers course staff both', async () => {
    const { GET } = (await import('../src/server/handlers/curriculum/enrolments/route')) as Handler
    const res = await GET!(owner.request(`/api/curriculum/enrolments?courseId=${courseId}`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { learners?: { userId: string }[] }
    expect((body.learners ?? []).map((l) => l.userId)).toContain(owner.actorId)
  })
})
