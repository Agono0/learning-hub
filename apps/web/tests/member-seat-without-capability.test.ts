/**
 * A seat with no capabilities is not a way in (#6115).
 *
 * #2832 (PR #6107) made accepting a plan-share invite create a member row whose role is a custom
 * role with an empty capability list. That is only safe if every handler that admits a member also
 * asks for a capability: a handler that checks the seat alone admits a person who holds no
 * `content.read`, no `reading.read` and no `vault.read` in the owner's workspace.
 *
 * This suite is the runtime half of the audit in #6115's PR. The member below is exactly that
 * person: a real account, a real seat in the owner's workspace, a real session, and a custom role
 * with `capabilities: []`. Every route in the table refused it with `capability_missing` before
 * this change; each one now refuses it on the capability, at the top of the handler, before it
 * reads a body or a row.
 *
 * The two routes at the end are the other half of the finding: a member's own rows are the seat's
 * business, so a capability-less member still reads them, and that is pinned too so a later change
 * cannot turn "the seat is the whole check" into "the seat is no check".
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { type RouteModules, routes } from './helpers/json'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-seat-no-caps-')), 'r.db')

let H: RouteModules
let owner: TestOwner
let member: TestMember
let workspaceId: string

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const admin = await import('@learning-hub/db/repos/workspace-admin')
  H = routes({
    collaborative: await import('@/server/handlers/collaborative/route'),
    candidates: await import('@/server/handlers/comments/orphans/candidates/route'),
    orphans: await import('@/server/handlers/comments/orphans/route'),
    leagues: await import('@/server/handlers/leagues/route'),
    marketplace: await import('@/server/handlers/marketplace/route'),
    resultLink: await import('@/server/handlers/search/result-link/route'),
    reopen: await import('@/server/handlers/threads/[id]/reopen/route'),
    resolve: await import('@/server/handlers/threads/[id]/resolve/route'),
    planCopy: await import('@/server/handlers/share/plan/copy/route'),
    me: await import('@/server/handlers/me/route'),
    meAccess: await import('@/server/handlers/me/access/route'),
    reminders: await import('@/server/handlers/planner/reminders/route'),
    snapshots: await import('@/server/handlers/snapshots/route'),
    terms: await import('@/server/handlers/terms/route'),
    vaultMarks: await import('@/server/handlers/vault/health/marks/route'),
    workspaceMe: await import('@/server/handlers/workspaces/[id]/me/route'),
    courseAuthoring: await import('@/server/handlers/course-authoring/route'),
  })
  owner = await makeTestOwner()
  workspaceId = db.createWorkspace({
    name: 'Seats',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  // The role #2832 grants: a real role, a real seat, no capabilities at all.
  const role = admin.createCustomRole({
    workspaceId,
    actorId: owner.actorId,
    name: 'Invited, nothing yet',
    baseRole: 'viewer',
    capabilities: [],
  })
  member = await makeTestMember({ workspaceId, role: role.id })
})

describe('a member who holds the seat and no capability is refused', () => {
  const cases: [string, () => Promise<Response>][] = [
    ['GET /api/collaborative', () => H.collaborative.GET(member.request('/api/collaborative'))],
    [
      'GET /api/comments/orphans/candidates',
      () =>
        H.candidates.GET(
          member.request(
            `/api/comments/orphans/candidates?workspaceId=${workspaceId}&threadId=01J00000000000000000000000`,
          ),
        ),
    ],
    [
      'POST /api/comments/orphans',
      () =>
        H.orphans.POST(member.request(`/api/comments/orphans?workspaceId=${workspaceId}`, { method: 'POST' })),
    ],
    ['GET /api/leagues', () => H.leagues.GET(member.request('/api/leagues'))],
    ['GET /api/marketplace', () => H.marketplace.GET(member.request('/api/marketplace'))],
    [
      'GET /api/search/result-link',
      () =>
        H.resultLink.GET(member.request(`/api/search/result-link?workspaceId=${workspaceId}`)),
    ],
    [
      'POST /api/threads/[id]/reopen',
      () =>
        H.reopen.POST(
          member.request('/api/threads/01J00000000000000000000000/reopen', { method: 'POST' }),
          ctx('01J00000000000000000000000'),
        ),
    ],
    [
      'POST /api/threads/[id]/resolve',
      () =>
        H.resolve.POST(
          member.request('/api/threads/01J00000000000000000000000/resolve', { method: 'POST' }),
          ctx('01J00000000000000000000000'),
        ),
    ],
    [
      'POST /api/share/plan/copy',
      () => H.planCopy.POST(member.request('/api/share/plan/copy', { method: 'POST' })),
    ],
    [
      'GET /api/planner/reminders',
      () => H.reminders.GET(member.request(`/api/planner/reminders?workspaceId=${workspaceId}`)),
    ],
  ]

  it.each(cases)('%s answers capability_missing', async (_route, call) => {
    const res = await call()
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })
})

describe('a route that never admits a member refuses the session before any seat check', () => {
  // These handlers call `requirePrincipal` without `allowMember`, so the seat check below it never
  // runs for a member: the answer is `not_owner`. That is not a capability check, and the row in
  // the audit says so, but it is what makes the seat alone safe there, so it is pinned.
  const cases: [string, () => Promise<Response>][] = [
    ['GET /api/me/access', () => H.meAccess.GET(member.request('/api/me/access'))],
    [
      'GET /api/snapshots',
      () => H.snapshots.GET(member.request(`/api/snapshots?workspaceId=${workspaceId}`)),
    ],
    ['GET /api/terms', () => H.terms.GET(member.request(`/api/terms?workspaceId=${workspaceId}`))],
    [
      'GET /api/vault/health/marks',
      () => H.vaultMarks.GET(member.request(`/api/vault/health/marks?workspaceId=${workspaceId}`)),
    ],
    [
      'GET /api/workspaces/[id]/me',
      () => H.workspaceMe.GET(member.request(`/api/workspaces/${workspaceId}/me`), ctx(workspaceId)),
    ],
  ]

  it.each(cases)('%s answers not_owner', async (_route, call) => {
    const res = await call()
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('not_owner')
  })
})

describe('a member reads their own rows on the seat alone, and that is pinned', () => {
  it('GET /api/me answers the capability-less member', async () => {
    const res = await H.me.GET(member.request('/api/me'))
    expect(res.status).toBe(200)
  })

  it('GET /api/share/plan/copy lists the plans their own account copied', async () => {
    const res = await H.planCopy.GET(member.request('/api/share/plan/copy'))
    expect(res.status).toBe(200)
    expect(((await res.json()) as { plans: unknown[] }).plans).toEqual([])
  })
})

describe('the course authoring route splits: the learner keeps their own rows, the author needs the capability', () => {
  it('refuses a capability-less member on the author side', async () => {
    const res = await H.courseAuthoring.GET(
      member.request(`/api/course-authoring?workspaceId=${workspaceId}`),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })

  it('answers the same member on the learner view', async () => {
    // The learner branch reads `learnerId` from the principal's own actor id, never from the query,
    // so a member can only ever be answered about themselves. This pins that the branch is still
    // reachable for a member whose role carries nothing, which is the baseline the split relies on.
    const res = await H.courseAuthoring.GET(
      member.request(`/api/course-authoring?workspaceId=${workspaceId}&view=learner`),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { notes: unknown[]; outcomes: unknown[] }
    expect(body.notes).toEqual([])
    expect(body.outcomes).toEqual([])
  })
})
