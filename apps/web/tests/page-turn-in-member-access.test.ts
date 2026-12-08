/**
 * Members reach the submissions routes (issue #5712), and the page-level check is what keeps that
 * from opening a hole.
 *
 * Until now these routes admitted the install owner only. They now take a member session
 * (`allowMember`), so the guards the earlier changes put on the rows are exercised by a second
 * person for the first time:
 *
 *   - turn-in judges the caller's effective role on the PAGE (grants, deny rows, then the seat), not
 *     just the workspace seat, before it freezes the page into a copy the caller can read back;
 *   - only a workspace admin makes an assignment;
 *   - only a teacher named on the row opens, reopens or splits;
 *   - only a member of the work withdraws it, and another student cannot read it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { addPageWorkspaceMember, createVerifiedSession, setPageGrant } from '@learning-hub/db'
import { listTurnIns } from '@learning-hub/db/repos/page-turn-ins'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-turn-in-')), 'db.sqlite')

const STUDENT = 'actor-student-1'
const OTHER = 'actor-student-2'
const TEACHER = 'actor-teacher-1'
const ADMIN = 'actor-admin-1'
const OUTSIDER = 'actor-outsider-1'
const assignment = 'essay-1'

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  submissions: typeof import('@/server/handlers/assignments/[id]/submissions/route')
  withdraw: typeof import('@/server/handlers/submissions/[id]/withdraw/route')
}

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    submissions: await import('@/server/handlers/assignments/[id]/submissions/route'),
    withdraw: await import('@/server/handlers/submissions/[id]/withdraw/route'),
  }
})

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

/** A session for a member, the way the app issues one: a real row and a real token. */
const memberHeaders = (actorId: string, workspaceId: string | null): Record<string, string> => {
  const session = createVerifiedSession({
    actorId,
    kind: 'browser',
    deviceLabel: 'test',
    workspaceId,
  })
  return { cookie: `lh_session=${encodeURIComponent(session.token)}` }
}

const req = (path: string, method: string, headers: Record<string, string>, body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

async function room(name: string) {
  const owner = ownerHeaders()
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', owner, { action: 'create', name }))
  ).json()
  const workspaceId = workspace.id as string
  const page = async (title: string) =>
    (
      await (
        await H.pages.POST(
          req(`pages?workspaceId=${workspaceId}`, 'POST', owner, {
            title,
            markdown: `# ${title}\n\nThe argument.`,
          }),
        )
      ).json()
    ).page.id as string
  for (const [principalId, role] of [
    [STUDENT, 'viewer'],
    [OTHER, 'viewer'],
    [TEACHER, 'viewer'],
    [ADMIN, 'admin'],
  ] as const)
    addPageWorkspaceMember({ workspaceId, principalId, role })
  const r = {
    workspaceId,
    scope: `workspaceId=${workspaceId}`,
    open: await page('Open page'),
    hidden: await page('Hidden page'),
  }
  // A deny row on one page: the seat still gives the student the other page.
  setPageGrant({ pageId: r.hidden, principalId: STUDENT, level: 'view', effect: 'deny' })
  return r
}
type Room = Awaited<ReturnType<typeof room>>

// The outsider holds no seat anywhere, so its session stays unpinned like the seatless ones.
const pinFor = (r: Room, as: string) => (as === OUTSIDER ? null : r.workspaceId)

const post = (r: Room, as: string, body: Record<string, unknown>, id = assignment) =>
  H.submissions.POST(
    req(`assignments/${id}/submissions?${r.scope}`, 'POST', memberHeaders(as, pinFor(r, as)), body),
    ctx(id),
  )

const makeAssignment = async (r: Room) =>
  post(r, ADMIN, { action: 'create-assignment', teacherIds: [TEACHER] })

const turnIn = (r: Room, as: string, pageId: string) => post(r, as, { action: 'turn-in', pageId })

const withdraw = (r: Room, as: string, id: string) =>
  H.withdraw.POST(
    req(`submissions/${id}/withdraw?${r.scope}`, 'POST', memberHeaders(as, pinFor(r, as)), {}),
    ctx(id),
  )

const listFor = async (r: Room, as: string, asTeacher = false) =>
  (
    await (
      await H.submissions.GET(
        req(
          `assignments/${assignment}/submissions?${r.scope}${asTeacher ? '&asTeacher=1' : ''}`,
          'GET',
          memberHeaders(as, pinFor(r, as)),
        ),
        ctx(assignment),
      )
    ).json()
  ).submissions as Array<{ id: string }>

it('lets a member turn in a page their access reaches, recorded as them (5712)', async () => {
  const r = await room('Allowed flow')
  expect((await makeAssignment(r)).status).toBe(201)
  const res = await turnIn(r, STUDENT, r.open)
  expect(res.status).toBe(201)
  expect((await res.json()).submission.submittedBy).toBe(STUDENT)
})

it('refuses a member a page a deny row hides from them, and freezes nothing (5712)', async () => {
  const r = await room('Hidden flow')
  await makeAssignment(r)
  const res = await turnIn(r, STUDENT, r.hidden)
  expect(res.status).toBe(404)
  expect((await res.json()).detail).toEqual({ code: 'not_found' })
  expect(listTurnIns(assignment).filter((row) => row.workspaceId === r.workspaceId)).toHaveLength(0)
  expect(await listFor(r, STUDENT)).toHaveLength(0)
})

it('refuses a member who has no seat in the workspace (5712)', async () => {
  const r = await room('Outsider')
  await makeAssignment(r)
  const res = await turnIn(r, OUTSIDER, r.open)
  expect(res.status).toBe(403)
  expect((await res.json()).code).toBe('wrong_workspace')
  expect(listTurnIns(assignment).filter((row) => row.workspaceId === r.workspaceId)).toHaveLength(0)
})

it('lets only a workspace admin make an assignment (5695)', async () => {
  const r = await room('Admin only')
  const refused = await post(r, STUDENT, { action: 'create-assignment', teacherIds: [STUDENT] })
  expect(refused.status).toBe(403)
  expect((await refused.json()).code).toBe('assignment.admin_only')
  // Nothing was created, so a turn in finds no assignment.
  const none = await turnIn(r, STUDENT, r.open)
  expect(none.status).toBe(404)
  expect((await none.json()).code).toBe('assignment.not_found')
  expect((await makeAssignment(r)).status).toBe(201)
})

it('lets only a teacher on the row open, reopen or split, and a teacher can (5673)', async () => {
  const r = await room('Teacher flow')
  await makeAssignment(r)
  const made = await (await turnIn(r, STUDENT, r.open)).json()
  const submissionId = made.submission.id as string

  for (const body of [
    { action: 'open', submissionId },
    { action: 'reopen', submissionId },
    { action: 'split', submissionId, weights: { [STUDENT]: 1 } },
  ]) {
    for (const as of [STUDENT, OTHER, ADMIN]) {
      const res = await post(r, as, body)
      expect(res.status, `${String(body.action)} as ${as}`).toBe(403)
      expect((await res.json()).code).toBe('submission.teacher_only')
    }
  }
  const [row] = listTurnIns(assignment).filter((x) => x.workspaceId === r.workspaceId)
  expect(row.openedAt).toBeNull()
  expect(row.reopenedAt).toBeNull()

  expect((await post(r, TEACHER, { action: 'open', submissionId })).status).toBe(200)
})

it('lets only a member of the work or a teacher share it as an example (5673)', async () => {
  const r = await room('Share flow')
  await makeAssignment(r)
  const made = await (await turnIn(r, STUDENT, r.open)).json()
  const submissionId = made.submission.id as string
  const refused = await post(r, OTHER, {
    action: 'share-example',
    submissionId,
    memberConsent: true,
  })
  expect(refused.status).toBe(403)
  expect((await refused.json()).code).toBe('submission.share_forbidden')
  expect(
    (await post(r, STUDENT, { action: 'share-example', submissionId, memberConsent: true })).status,
  ).toBe(200)
})

it('lets only a member of the work withdraw it (5696)', async () => {
  const r = await room('Withdraw flow')
  await makeAssignment(r)
  const made = await (await turnIn(r, STUDENT, r.open)).json()
  const id = made.submission.id as string
  const refused = await withdraw(r, OTHER, id)
  expect(refused.status).toBe(404)
  expect((await refused.json()).code).toBe('submission.not_found')
  expect(listTurnIns(assignment).find((x) => x.id === id)?.state).toBe('turned_in')
  expect((await withdraw(r, STUDENT, id)).status).toBe(200)
})

it("does not show a student another student's turn in (5712)", async () => {
  const r = await room('Read flow')
  await makeAssignment(r)
  const made = await (await turnIn(r, STUDENT, r.open)).json()
  const id = made.submission.id as string
  expect((await listFor(r, STUDENT)).map((x) => x.id)).toEqual([id])
  expect(await listFor(r, OTHER)).toHaveLength(0)
  // Asking as a teacher does not help a student who is not one.
  expect(await listFor(r, OTHER, true)).toHaveLength(0)
  expect((await listFor(r, TEACHER, true)).map((x) => x.id)).toEqual([id])
})
