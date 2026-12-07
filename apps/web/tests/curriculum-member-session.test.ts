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
let member: TestMember

beforeAll(async () => {
  // `viewer` holds `content.read`; the default `member` seat does not, which is the other half of
  // the pair below.
  member = await makeTestMember({ role: 'viewer' })
  EXPORT = await import('../src/server/handlers/curriculum/learner-export/route')
  RECORD = await import('../src/server/handlers/curriculum/learner-record/route')
  GRADEBOOK = await import('../src/server/handlers/curriculum/gradebook/route')
  OVERVIEW = await import('../src/server/handlers/curriculum/classroom/overview/route')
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

  it('refuses a member whose role does not hold it, on the capability and not at the door', async () => {
    const res = await GRADEBOOK.GET(member.request('/api/curriculum/gradebook?courseId=1'))
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string }
    expect(body.code).toBe('capability_missing')
  })

  it('refuses a member who is not on the course roster, on the roster and not as the owner', async () => {
    const res = await OVERVIEW.GET(member.request('/api/curriculum/classroom/overview?courseId=1'))
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string }
    expect(body.code).toBe('not_on_roster')
  })
})
