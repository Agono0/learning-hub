/**
 * A member session reaches the curriculum family, and the capability is the bound (#5163).
 *
 * `requirePrincipal` refuses every non-owner session unless the caller passes `allowMember`, and
 * `courseActor` never passed it, so a member was refused 403 `not_owner` before any capability was
 * read: a custom role holding `study.state` could not hand work in, and a learner could not read
 * their own record. Ruled 2026-12-07: pass `allowMember` in `courseActor` and let the capability
 * decide, with a test per direction - a member with the capability gets in, a member without it is
 * refused.
 *
 * Every request here goes through the real handler with a real credential: a seated member with a
 * real session, not a stubbed principal.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestMember, type TestMember } from './helpers/member-session'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-curriculum-member-')), 'm.db')

let EXPORT: typeof import('../src/server/handlers/curriculum/learner-export/route')
let RECORD: typeof import('../src/server/handlers/curriculum/learner-record/route')
let GRADEBOOK: typeof import('../src/server/handlers/curriculum/gradebook/route')
let OVERVIEW: typeof import('../src/server/handlers/curriculum/classroom/overview/route')
let ANNOUNCE: typeof import('../src/server/handlers/curriculum/announcements/route')
let ENROL: typeof import('../src/server/handlers/curriculum/enrolments/route')
let RESULT: typeof import('../src/server/handlers/curriculum/result/route')
let member: TestMember

beforeAll(async () => {
  // `viewer` holds `content.read`; the default `member` seat does not, which is the other half of
  // the pair below.
  member = await makeTestMember({ role: 'viewer' })
  EXPORT = await import('../src/server/handlers/curriculum/learner-export/route')
  RECORD = await import('../src/server/handlers/curriculum/learner-record/route')
  GRADEBOOK = await import('../src/server/handlers/curriculum/gradebook/route')
  OVERVIEW = await import('../src/server/handlers/curriculum/classroom/overview/route')
  ANNOUNCE = await import('../src/server/handlers/curriculum/announcements/route')
  ENROL = await import('../src/server/handlers/curriculum/enrolments/route')
  RESULT = await import('../src/server/handlers/curriculum/result/route')
})

describe('a member session on a curriculum route', () => {
  it('admits a member whose role holds the capability the route asks for', async () => {
    const res = await EXPORT.GET(member.request('/api/curriculum/learner-export'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean }
    expect(body.ok).toBe(true)
  })

  it('answers a member about their own record and nobody else', async () => {
    const res = await RECORD.GET(member.request('/api/curriculum/learner-record?courseId=1'))
    expect(res.status).toBe(404)
    const body = (await res.json()) as { error?: string }
    expect(body.error).toBe('unknown_course')
  })

  // A refusal either way, and the code records the order it is answered in: this member is not on the
  // course roster, so the roster answers before the capability does. Identity first, then
  // authorization - a caller should be told what it is before it is told what it lacks. The gradebook
  // is where that order is visible, because its access is the teaching roster (`classroomStaff`) and
  // not a capability: `viewer` holds `content.read`, which is not the question it asks.
  it('refuses a member the route will not serve, answering the roster before the capability', async () => {
    const res = await GRADEBOOK.GET(member.request('/api/curriculum/gradebook?courseId=1'))
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string }
    expect(body.code).toBe('not_on_roster')
  })

  it('refuses a member who is not on the course roster, on the roster and not as the owner', async () => {
    const res = await OVERVIEW.GET(member.request('/api/curriculum/classroom/overview?courseId=1'))
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string }
    expect(body.code).toBe('not_on_roster')
  })
})

/**
 * The same door, on the three routes that still asked for it twice: `courseActor` passed
 * `allowMember`, but the route's own `requirePrincipal` line did not, so the refusal came one line
 * earlier and the capability was never read. Each case below is what the route says once the door
 * is open; putting the bare call back answers 403 `not_owner` and fails here.
 */
describe('the curriculum routes that refused a member at the door', () => {
  it('lets a member reach the announcements list', async () => {
    const res = await ANNOUNCE.GET(member.request('/api/curriculum/announcements'))
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error?: string }).error).toBe('pass courseId')
  })

  it('still refuses a member who is not course staff the staff-only actions', async () => {
    const res = await ANNOUNCE.POST(
      member.request('/api/curriculum/announcements', {
        method: 'POST',
        json: { action: 'post', courseId: 1, title: 't', body: 'b' },
      }),
    )
    expect(res.status).toBe(403)
    // The role check inside, not the door: a viewer holds `content.read` and is refused for posting.
    expect(((await res.json()) as { code?: string }).code).toBe('staff_only')
  })

  it('lets a member list the courses they are enrolled in', async () => {
    const res = await ENROL.GET(member.request('/api/curriculum/enrolments'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; courses: unknown[] }
    expect(body.ok).toBe(true)
    expect(Array.isArray(body.courses)).toBe(true)
  })

  it('lets a member act on their own enrolment and keeps the course-level actions staff-only', async () => {
    // `enrol` is the learner's own act, so it is reached. An unknown course is then the repo's
    // answer, and the point here is only that it is not the door answering.
    const enrol = await ENROL.POST(
      member.request('/api/curriculum/enrolments', {
        method: 'POST',
        json: { action: 'enrol', courseId: 987654321 },
      }),
    )
    const enrolBody = (await enrol.json()) as { code?: string; error?: string }
    expect(enrol.status).not.toBe(403)
    expect(enrolBody.code).not.toBe('not_owner')

    // `publish` changes the course itself, so it asks the staff capability: a member is refused on
    // the capability behind the door rather than at the door.
    const publish = await ENROL.POST(
      member.request('/api/curriculum/enrolments', {
        method: 'POST',
        json: { action: 'publish', courseId: 1 },
      }),
    )
    expect(publish.status).toBe(403)
    expect(((await publish.json()) as { code?: string }).code).toBe('capability_missing')
  })

  it("refuses a key the learner actions, whatever scope it carries", async () => {
    const { makeTestOwner } = await import('./helpers/principal')
    const { mintRestrictedKey } = await import('./helpers/restricted-principal')
    const owner = await makeTestOwner()
    // Two keys, chosen for what they carry: `page:read` carries `content.read`, and `automation:read`
    // carries nothing this route reads. The check names no capability, so both must get the same
    // answer. A gate that named one would answer them differently, and the second key would be told
    // to go and mint a scope that does not exist - which is the signpost this route must not give.
    const answers: unknown[] = []
    for (const scope of ['page:read', 'automation:read']) {
      const key = mintRestrictedKey(owner, { scopes: [scope], origin: 'http://localhost:3000' })
      const res = await ENROL.POST(
        new Request('http://localhost:3000/api/curriculum/enrolments', {
          method: 'POST',
          headers: { ...key.headers, 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'enrol', courseId: 1 }),
        }),
      )
      const body = (await res.json()) as { code?: string }
      expect(res.status).toBe(403)
      expect(body.code).toBe('session_required')
      answers.push(body)
    }
    expect(answers[1]).toEqual(answers[0])
  })

  it("lets a member ask for their own result and not another learner's", async () => {
    const missing = await RESULT.GET(member.request('/api/curriculum/result'))
    expect(missing.status).toBe(400)

    const claimed = await RESULT.GET(
      member.request('/api/curriculum/result?submissionId=1&learnerId=u-somebody-else'),
    )
    expect(claimed.status).toBe(403)
    expect(((await claimed.json()) as { error?: string }).error).toBe('actor_mismatch')
  })
})
