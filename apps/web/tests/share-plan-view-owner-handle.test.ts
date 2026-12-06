/**
 * An invite-only plan share opens for the owner's account and for nobody else (#3478).
 *
 * `GET /api/share/plan/view` is public, and it resolves a principal to answer one question: does
 * this account hold an accepted invite on this share? It answered with `ownerHandle()` for ANY
 * resolved principal, and `ownerHandle()` names the install owner. So a workspace member's session
 * and any live API key were handed the owner's handle and read an invite-only share addressed to
 * the owner.
 *
 * Real handlers, a real database, real sessions and real keys. Nothing here is stubbed.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  addPageWorkspaceMember,
  apiKeysRepo,
  courses,
  examDates,
  getDb,
  issueMemberSession,
  lessons,
  studyPlans,
  tracks,
  units,
} from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-share-view-owner-')), 'db.sqlite')

const ORIGIN = 'http://localhost:3000'
const MEMBER = 'actor-share-view-member'

let owner: TestOwner
let workspacesRoute: typeof import('@/server/handlers/workspaces/route')
let planRoute: typeof import('@/server/handlers/share/plan/route')
let inviteRoute: typeof import('@/server/handlers/share/plan/invite/route')
let acceptRoute: typeof import('@/server/handlers/share/plan/invite/accept/route')
let viewRoute: typeof import('@/server/handlers/share/plan/view/route')

let inviteToken = ''
let linkToken = ''
let memberToken = ''
let memberKey = ''
let ownerKey = ''

/** One saved weekly plan over one course with one finished lesson, so the payload is real. */
function seedPlan(): number {
  const db = getDb()
  const trackId = db.insert(tracks).values({ title: 'Track' }).returning().all()[0]!.id
  const courseId = db.insert(courses).values({ trackId, title: 'Biology' }).returning().all()[0]!.id
  const unitId = db.insert(units).values({ courseId, title: 'Cells' }).returning().all()[0]!.id
  db.insert(lessons)
    .values({ unitId, title: 'Membranes', completedAt: '2026-12-01T10:00:00.000Z' })
    .run()
  db.insert(examDates).values({ courseId, title: 'Midterm', date: '2027-03-01' }).run()
  return db
    .insert(studyPlans)
    .values({
      weeklyMinutes: 300,
      restDay: 6,
      plan: {
        weeks: 4,
        weeklyMinutes: 300,
        restDay: 6,
        blocks: [{ day: 0, minutes: 60, courseId, label: 'Biology' }],
      } as never,
    })
    .returning()
    .all()[0]!.id
}

const createShare = async (body: Record<string, unknown>): Promise<Record<string, unknown>> => {
  const res = await planRoute.POST(owner.request('/api/share/plan', { method: 'POST', json: body }))
  expect(res.status).toBe(201)
  return (await res.json()) as Record<string, unknown>
}

/** An invite-only share whose invite names the owner and has been accepted by the owner. */
async function acceptedInviteShare(planId: number): Promise<string> {
  const share = await createShare({ planId, visibility: 'invite' })
  const shareId = String(share.id)
  const handleRes = await planRoute.GET(owner.request('/api/share/plan'))
  const { handle } = (await handleRes.json()) as { handle: string }
  const created = await inviteRoute.POST(
    owner.request('/api/share/plan/invite', {
      method: 'POST',
      json: { shareId, handle, confirmedResolvedName: true },
    }),
  )
  expect(created.status).toBe(201)
  const inviteId = String(((await created.json()) as { id: string }).id)
  const accepted = await acceptRoute.POST(
    owner.request('/api/share/plan/invite/accept', { method: 'POST', json: { inviteId } }),
  )
  expect(accepted.status).toBe(200)
  return String(share.token)
}

/** The public viewer route, with whatever credential the case wants to present. */
function view(token: string, headers?: Record<string, string>): Promise<Response> {
  const req = new Request(
    `${ORIGIN}/api/share/plan/view?token=${encodeURIComponent(token)}&today=2027-02-01`,
    headers ? { headers } : undefined,
  )
  return viewRoute.GET(req)
}

const memberSessionHeaders = (): Record<string, string> => ({
  cookie: `lh_session=${encodeURIComponent(memberToken)}`,
  host: new URL(ORIGIN).host,
  'sec-fetch-site': 'same-origin',
})

const keyHeaders = (key: string): Record<string, string> => ({
  authorization: `Bearer ${key}`,
  host: new URL(ORIGIN).host,
})

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  workspacesRoute = await import('@/server/handlers/workspaces/route')
  planRoute = await import('@/server/handlers/share/plan/route')
  inviteRoute = await import('@/server/handlers/share/plan/invite/route')
  acceptRoute = await import('@/server/handlers/share/plan/invite/accept/route')
  viewRoute = await import('@/server/handlers/share/plan/view/route')

  // A page workspace, created the way the app creates one, so a member session and a member key
  // both authenticate against a real page seat (PRM-004).
  const wsRes = await workspacesRoute.POST(
    owner.request('/api/workspaces', {
      method: 'POST',
      json: { action: 'create', name: 'Share view member' },
    }),
  )
  const { workspace } = (await wsRes.json()) as { workspace: { id: string } }
  const workspaceId = workspace.id
  addPageWorkspaceMember({ workspaceId, principalId: MEMBER, role: 'editor' })
  memberToken = issueMemberSession({ workspaceId, principalId: MEMBER }).token
  memberKey = apiKeysRepo.createApiKey({
    workspaceId,
    principalId: MEMBER,
    label: 'member key',
    scopes: ['page:read'],
  }).value
  ownerKey = apiKeysRepo.createApiKey({
    workspaceId,
    principalId: owner.actorId,
    label: 'owner key',
    scopes: ['page:read'],
  }).value

  const planId = seedPlan()
  inviteToken = await acceptedInviteShare(planId)
  const link = await createShare({ planId, visibility: 'link' })
  linkToken = String(link.token)
})

describe('an invite-only share addressed to the owner', () => {
  it('opens for the owner, with the payload the share allows', async () => {
    const res = await view(inviteToken, ownerSessionHeaders())
    expect(res.status).toBe(200)
    const body = (await res.json()) as { payload: { title: string; mode: string } }
    expect(body.payload.title).toBe('Biology')
    expect(body.payload.mode).toBe('plan')
  })

  it('opens for the owner acting by key', async () => {
    expect((await view(inviteToken, keyHeaders(ownerKey))).status).toBe(200)
  })

  it('does not open for a workspace member session', async () => {
    const res = await view(inviteToken, memberSessionHeaders())
    expect(res.status).toBe(404)
  })

  it('does not open for a workspace member key', async () => {
    const res = await view(inviteToken, keyHeaders(memberKey))
    expect(res.status).toBe(404)
  })

  it('does not open for an anonymous reader', async () => {
    expect((await view(inviteToken)).status).toBe(404)
  })
})

describe('a link share', () => {
  it('still opens for an anonymous reader', async () => {
    const res = await view(linkToken)
    expect(res.status).toBe(200)
  })

  it('still opens for a member, whose credential changes nothing on a link share', async () => {
    expect((await view(linkToken, memberSessionHeaders())).status).toBe(200)
  })
})

function ownerSessionHeaders(): Record<string, string> {
  return {
    cookie: owner.cookie,
    host: new URL(ORIGIN).host,
    'sec-fetch-site': 'same-origin',
  }
}
