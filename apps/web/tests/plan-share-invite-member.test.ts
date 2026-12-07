/**
 * Accepting a plan-share invite makes the person a member (PRM-101 rule 2, PRM-002 rule 5, #2832).
 *
 * Before this, the accepting handle came from the install owner's own identity, so an invited person
 * was judged as the owner and the `wrong-account` refusal could never fire. Now the accept creates
 * the member row with the invited handle in the share owner's seat, and proceeds under that handle.
 * These tests hold the three answers: a member is created and named, a handle another member already
 * holds is refused, and the owner still accepts under the owner's own handle.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { and, eq, isNull } from 'drizzle-orm'
import {
  courses,
  createPlanInvite,
  createVerifiedSession,
  createPlanShare,
  createWorkspace,
  getDb,
  lessons,
  ownerHandle,
  studyPlans,
  tracks,
  units,
  workspaceMembers,
} from '@learning-hub/db'
import { loadMemberCapabilities } from '@learning-hub/db/repos/workspace-audit-trail'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-invite-member-')), 'db.db')

let owner: TestOwner
let member: TestOwner
let workspaceId: string
let route: typeof import('@/server/handlers/share/plan/invite/accept/route')
let viewRoute: typeof import('@/server/handlers/share/plan/view/route')
let planId = 0
const HANDLE = 'friend_handle'

beforeAll(async () => {
  const { initDb } = await import('@learning-hub/db')
  await initDb({ path: process.env.LEARNING_HUB_DB })
  route = await import('@/server/handlers/share/plan/invite/accept/route')
  viewRoute = await import('@/server/handlers/share/plan/view/route')
  owner = await makeTestOwner()
  workspaceId = createWorkspace({
    name: 'Shared study',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.com',
    creatorLanguage: 'en',
  }).workspaceId
  const db = getDb()
  const trackId = db.insert(tracks).values({ title: 'Track' }).returning().all()[0]!.id
  const courseId = db.insert(courses).values({ trackId, title: 'Biology' }).returning().all()[0]!.id
  const unitId = db.insert(units).values({ courseId, title: 'Cells' }).returning().all()[0]!.id
  db.insert(lessons).values({ unitId, title: 'Membranes' }).run()
  planId = db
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
  member = sessionFor('actor-invited-friend')
})

/**
 * A person with an account and no seat in any workspace: the exact caller an invite is for. The
 * session is minted for the actor directly, because every other path to a session needs a seat, and
 * needing a seat is the thing acceptance is supposed to remove.
 */
function sessionFor(actorId: string): TestOwner {
  const { token } = createVerifiedSession({ actorId, kind: 'browser', deviceLabel: 'test' })
  const origin = 'http://localhost:3000'
  return {
    actorId,
    cookie: `lh_session=${encodeURIComponent(token)}`,
    request(path, init = {}) {
      const { json, ...rest } = init
      const headers = new Headers(rest.headers)
      headers.set('cookie', `lh_session=${encodeURIComponent(token)}`)
      headers.set('host', new URL(origin).host)
      headers.set('sec-fetch-site', 'same-origin')
      let body = rest.body
      if (json !== undefined) {
        headers.set('content-type', 'application/json')
        body = JSON.stringify(json)
      }
      return new Request(new URL(path, origin), { ...rest, headers, body })
    },
    bearer: () => ({}),
  }
}

const shareFor = (handle: string): { inviteId: string; token: string } => {
  const made = createPlanShare({ planId, actorId: owner.actorId, visibility: 'invite' })
  if (!made.ok) throw new Error(made.refusal)
  const invited = createPlanInvite({
    shareId: made.share.id,
    actorId: owner.actorId,
    handle,
    confirmedResolvedName: true,
  })
  if (!invited.ok) throw new Error(invited.refusal)
  return { inviteId: invited.invite.id, token: made.token }
}

const inviteFor = (handle: string): string => shareFor(handle).inviteId

const open = (who: TestOwner, token: string) =>
  viewRoute.GET(who.request(`/api/share/plan/view?token=${encodeURIComponent(token)}`))

const accept = (who: TestOwner, inviteId: string) =>
  route.POST(who.request('/api/share/plan/invite/accept', { method: 'POST', json: { inviteId } }))

const memberRow = (actorId: string) =>
  getDb()
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.actorId, actorId),
        isNull(workspaceMembers.removedAt),
      ),
    )
    .get()

describe('accepting an invite makes the person a member', () => {
  it('creates the member with the invited handle in the share owner seat, and accepts', async () => {
    expect(memberRow(member.actorId)).toBeUndefined()
    const res = await accept(member, inviteFor(HANDLE))
    expect(res.status).toBe(200)
    expect((await res.json()).state).toBe('accepted')

    const row = memberRow(member.actorId)
    expect(row).toBeTruthy()
    expect(row?.handle).toBe(HANDLE)
    expect(row?.state).toBe('active')
    // The seat grants nothing: the plan the invite names is all this person reaches. A built-in role
    // would have handed them content.read, reading.read and vault.read over the owner's workspace.
    expect(loadMemberCapabilities(workspaceId, row?.id).capabilities).toEqual([])
  })

  it('refuses a handle another member already holds, and writes no member', async () => {
    getDb()
      .insert(workspaceMembers)
      .values({
        id: 'member-holds-the-handle',
        workspaceId,
        email: 'other@example.com',
        displayName: 'Other',
        role: 'member',
        state: 'active',
        handle: 'taken_handle',
        actorId: 'actor-someone-else',
        joinedAt: new Date().toISOString(),
        updatedAt: Date.now(),
      })
      .run()
    const newcomer = sessionFor('actor-second-newcomer')
    const res = await accept(newcomer, inviteFor('taken_handle'))
    expect(res.status).toBe(409)
    expect((await res.json()).code).toBe('handle-taken')
    expect(memberRow('actor-second-newcomer')).toBeUndefined()
  })

  it('still lets the owner accept under the owner handle', async () => {
    const res = await accept(owner, inviteFor(ownerHandle()))
    expect(res.status).toBe(200)
    expect((await res.json()).state).toBe('accepted')
  })
})

describe('a share is opened by the handle it was addressed to, and by nobody else', () => {
  it('opens for the member who accepted it, under the handle the invite named', async () => {
    const { inviteId, token } = shareFor('opened_handle')
    const reader = sessionFor('actor-opened-reader')
    expect((await open(reader, token)).status).toBe(404)
    expect((await accept(reader, inviteId)).status).toBe(200)
    const res = await open(reader, token)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { payload: { title?: string }; readOnly: boolean }
    expect(body.readOnly).toBe(true)
  })

  it('stays closed to a member session the invite does not name', async () => {
    const { token } = shareFor('only_this_handle')
    const stranger = sessionFor('actor-uninvited-member')
    expect((await open(stranger, token)).status).toBe(404)
  })
})
