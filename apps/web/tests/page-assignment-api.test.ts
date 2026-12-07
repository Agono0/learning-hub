/**
 * The teachers and the deadline belong to the assignment, not to the request that hands work in
 * (issues #5695 and #5696).
 *
 * The submissions routes admit the install owner only today (`requirePrincipal` without
 * `allowMember`), and these route tests have one principal. A turn in made by someone else is
 * therefore seeded through the repo, with the members and teachers a real student turn in would
 * carry, and the owner plays the caller who must be refused. What this proves: the teachers and the
 * deadline come from the assignment row and the body cannot express them, a caller who is not a
 * member cannot withdraw, and a submission or assignment from another workspace answers 404 and is
 * left alone.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { createTurnIn, getMemberTurnIn } from '@learning-hub/db/repos/page-turn-ins'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-assignment-')), 'db.sqlite')

const STUDENT = 'actor-student-1'
const TEACHER = 'actor-teacher-1'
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

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

async function room(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const workspaceId = workspace.id as string
  const created = await (
    await H.pages.POST(
      req(`pages?workspaceId=${workspaceId}`, 'POST', {
        title: 'Essay',
        markdown: '# Draft\n\nThe argument.',
      }),
    )
  ).json()
  return { workspaceId, scope: `workspaceId=${workspaceId}`, pageId: created.page.id as string }
}
type Room = Awaited<ReturnType<typeof room>>

const post = (scope: string, body: Record<string, unknown>, id = assignment) =>
  H.submissions.POST(req(`assignments/${id}/submissions?${scope}`, 'POST', body), ctx(id))

const createAssignment = (r: Room, extra: Record<string, unknown> = {}, id = assignment) =>
  post(r.scope, { action: 'create-assignment', teacherIds: [TEACHER], ...extra }, id)

/** A turn in made by the student, in the assignment's workspace, as the route would store it. */
function seedStudentTurnIn(r: Room, teacherIds: string[] = [TEACHER]) {
  return createTurnIn({
    id: `turn-in-seeded-${r.workspaceId}`,
    assignmentId: assignment,
    pageId: r.pageId,
    workspaceId: r.workspaceId,
    submittedBy: STUDENT,
    memberIds: [STUDENT],
    teacherIds,
    frozen: {
      pageId: r.pageId,
      versionId: 'v-1',
      title: 'Essay',
      markdown: 'The argument.',
      frozenAtMs: Date.now(),
    },
  })
}

const listed = async (scope: string) =>
  (
    await (
      await H.submissions.GET(
        req(`assignments/${assignment}/submissions?${scope}&asTeacher=1`),
        ctx(assignment),
      )
    ).json()
  ).submissions as Array<{
    id: string
    state: string
    teacherIds: string[]
    openedAt: number | null
    reopenedAt: number | null
    credit: unknown
  }>

it('creates an assignment once per id and keeps the teachers on it (5695)', async () => {
  const r = await room('Create flow')
  const made = await createAssignment(r)
  expect(made.status).toBe(201)
  expect((await made.json()).assignment.teacherIds).toEqual([TEACHER])
  expect((await createAssignment(r)).status).toBe(409)
  // A teacher list is required: an assignment nobody can grade is refused.
  expect((await createAssignment(r, { teacherIds: [] }, 'empty')).status).toBe(400)
})

it('takes the teachers from the assignment, and a body that names its own is refused (5695)', async () => {
  const r = await room('Body flow')
  await createAssignment(r, { teacherIds: [TEACHER] })

  for (const extra of [
    { teacherIds: [ownerActorId()] },
    { dueAt: 1 },
    { closesAt: Date.now() + 60_000 },
    { zone: 'UTC' },
  ]) {
    const res = await post(r.scope, { action: 'turn-in', pageId: r.pageId, ...extra })
    expect(res.status, JSON.stringify(extra)).toBe(400)
  }
  expect(await listed(r.scope)).toHaveLength(0)

  const made = await post(r.scope, { action: 'turn-in', pageId: r.pageId })
  expect(made.status).toBe(201)
  const submission = (await made.json()).submission as { id: string; teacherIds: string[] }
  expect(submission.teacherIds).toEqual([TEACHER])

  // The caller turned this in and the assignment does not name them as a teacher.
  for (const body of [
    { action: 'open', submissionId: submission.id },
    { action: 'reopen', submissionId: submission.id },
    { action: 'split', submissionId: submission.id, weights: { [ownerActorId()]: 1 } },
  ]) {
    const res = await post(r.scope, body)
    expect(res.status, String(body.action)).toBe(403)
    expect((await res.json()).code).toBe('submission.teacher_only')
  }
  const [row] = await listed(r.scope)
  expect(row.openedAt).toBeNull()
  expect(row.reopenedAt).toBeNull()
  expect(row.credit).toBeNull()
})

it('reads the deadline from the assignment (5695)', async () => {
  const closed = await room('Closed flow')
  await createAssignment(closed, { closesAt: Date.now() - 60_000 })
  const res = await post(closed.scope, { action: 'turn-in', pageId: closed.pageId })
  expect(res.status).toBe(409)
  expect((await res.json()).code).toBe('assignment_closed')
})

it('refuses a turn in to an assignment that does not exist in this workspace (5695)', async () => {
  const a = await room('Has it')
  const b = await room('Lacks it')
  await createAssignment(a)
  const none = await post(b.scope, { action: 'turn-in', pageId: b.pageId })
  expect(none.status).toBe(404)
  expect((await none.json()).code).toBe('assignment.not_found')
  expect(
    (await post(a.scope, { action: 'turn-in', pageId: a.pageId }, 'no-such-assignment')).status,
  ).toBe(404)
})

it('does not let a caller who is not a member withdraw, and leaves it turned in (5696)', async () => {
  const r = await room('Withdraw flow')
  const seeded = seedStudentTurnIn(r)
  // The caller is the owner, who is not a member of this student's work.
  const res = await H.withdraw.POST(
    req(`submissions/${seeded.id}/withdraw?${r.scope}`, 'POST', {}),
    ctx(seeded.id),
  )
  expect(res.status).toBe(404)
  expect(
    getMemberTurnIn({ id: seeded.id, workspaceId: r.workspaceId, actorId: STUDENT })?.state,
  ).toBe('turned_in')
})

it('answers 404 for another workspace on withdraw, and nothing is withdrawn (5696)', async () => {
  const a = await room('Workspace A')
  const b = await room('Workspace B')
  const seeded = seedStudentTurnIn(a)
  const res = await H.withdraw.POST(
    req(`submissions/${seeded.id}/withdraw?${b.scope}`, 'POST', {}),
    ctx(seeded.id),
  )
  expect(res.status).toBe(404)
  expect(
    getMemberTurnIn({ id: seeded.id, workspaceId: a.workspaceId, actorId: STUDENT })?.state,
  ).toBe('turned_in')
})

it('still lets a member withdraw their own turn in until it is opened (5696)', async () => {
  const r = await room('Own')
  await createAssignment(r, { teacherIds: [ownerActorId()] })
  const made = await (await post(r.scope, { action: 'turn-in', pageId: r.pageId })).json()
  const id = made.submission.id as string
  const withdraw = () =>
    H.withdraw.POST(req(`submissions/${id}/withdraw?${r.scope}`, 'POST', {}), ctx(id))
  expect((await withdraw()).status).toBe(200)

  const o = await room('Own opened')
  await createAssignment(o, { teacherIds: [ownerActorId()] })
  const second = await (await post(o.scope, { action: 'turn-in', pageId: o.pageId })).json()
  await post(o.scope, { action: 'open', submissionId: second.submission.id })
  const refused = await H.withdraw.POST(
    req(`submissions/${second.submission.id}/withdraw?${o.scope}`, 'POST', {}),
    ctx(second.submission.id),
  )
  expect(refused.status).toBe(409)
})
