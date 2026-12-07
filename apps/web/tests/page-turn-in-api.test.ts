/**
 * Turning a shared page in over HTTP (spec 09 COL-1080 to COL-1085): the guards, the frozen copy,
 * one turn in per assignment, late marking against a due date, the hard close, the group list,
 * withdraw, reopen, the hand split and sharing an example.
 */
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'turnin-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  grants: typeof import('@/server/handlers/pages/[id]/grants/route')
  submissions: typeof import('@/server/handlers/assignments/[id]/submissions/route')
  withdraw: typeof import('@/server/handlers/submissions/[id]/withdraw/route')
}

const assignment = 'essay-1'

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const anonymous = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    grants: await import('@/server/handlers/pages/[id]/grants/route'),
    submissions: await import('@/server/handlers/assignments/[id]/submissions/route'),
    withdraw: await import('@/server/handlers/submissions/[id]/withdraw/route'),
  }
})

type AssignmentOpts = {
  teacherIds?: string[]
  dueAt?: number | null
  closesAt?: number | null
  zone?: string | null
}

/** A workspace, a page in it, and the assignment 'essay-1' the page is turned in to. */
async function page(name = 'Coursework', opts: AssignmentOpts = {}) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const created = await (
    await H.pages.POST(
      req(`pages?workspaceId=${workspace.id}`, 'POST', {
        title: 'Essay',
        markdown: '# Draft\n\nThe argument.',
      }),
    )
  ).json()
  const made = await H.submissions.POST(
    req(`assignments/${assignment}/submissions?workspaceId=${workspace.id}`, 'POST', {
      action: 'create-assignment',
      teacherIds: opts.teacherIds ?? [ownerActorId()],
      dueAt: opts.dueAt ?? null,
      closesAt: opts.closesAt ?? null,
      zone: opts.zone ?? null,
    }),
    ctx(assignment),
  )
  expect(made.status).toBe(201)
  return {
    workspaceId: workspace.id as string,
    scope: `workspaceId=${workspace.id}`,
    id: created.page.id as string,
  }
}

const turnIn = (pageId: string, scope: string, body: Record<string, unknown> = {}) =>
  H.submissions.POST(
    req(`assignments/${assignment}/submissions?${scope}`, 'POST', {
      action: 'turn-in',
      pageId,
      ...body,
    }),
    ctx(assignment),
  )
const act = (scope: string, body: Record<string, unknown>) =>
  H.submissions.POST(
    req(`assignments/${assignment}/submissions?${scope}`, 'POST', body),
    ctx(assignment),
  )

it('refuses an anonymous caller', async () => {
  const { scope, id } = await page()
  expect(
    (
      await H.submissions.GET(
        anonymous(`assignments/${assignment}/submissions?${scope}`),
        ctx(assignment),
      )
    ).status,
  ).toBe(401)
  const written = await H.submissions.POST(
    anonymous(`assignments/${assignment}/submissions?${scope}`, 'POST', {
      action: 'turn-in',
      pageId: id,
    }),
    ctx(assignment),
  )
  expect(written.status).toBe(401)
  expect(
    (await H.withdraw.POST(anonymous(`submissions/x/withdraw?${scope}`, 'POST', {}), ctx('x')))
      .status,
  ).toBe(401)
})

it('answers 404 for a page in another workspace', async () => {
  const mine = await page('Mine')
  const other = await page('Other')
  expect((await turnIn(mine.id, other.scope)).status).toBe(404)
})

it('freezes the page and hands it in once', async () => {
  const { scope, id } = await page()
  const first = await turnIn(id, scope)
  expect(first.status).toBe(201)
  const body = await first.json()
  expect(body.submission.frozen.markdown).toContain('The argument.')
  expect(body.submission.state).toBe('turned_in')
  expect(body.submission.late).toBe(false)
  expect(body.submission.memberIds).toContain(ownerActorId())

  const second = await turnIn(id, scope)
  expect(second.status).toBe(409)
  expect((await second.json()).code).toBe('turn_in.exists')
})

it('keeps the frozen copy while the page moves on', async () => {
  const { scope, id } = await page()
  const first = await (await turnIn(id, scope)).json()
  await H.detail.PATCH(
    req(`pages/${id}?${scope}`, 'PATCH', { markdown: '# Draft\n\nRewritten after turn in.' }),
    ctx(id),
  )
  const listed = await (
    await H.submissions.GET(req(`assignments/${assignment}/submissions?${scope}`), ctx(assignment))
  ).json()
  const row = listed.submissions.find((s: { id: string }) => s.id === first.submission.id)
  expect(row.frozen.markdown).toContain('The argument.')
  expect(row.frozen.markdown).not.toContain('Rewritten')
})

it('marks a late turn in instead of refusing it, and refuses past the hard close', async () => {
  const late = await page('Late essay', { dueAt: Date.now() - 60_000 })
  const lateBody = await (await turnIn(late.id, late.scope)).json()
  expect(lateBody.submission.late).toBe(true)

  const closed = await page('Closed essay', { closesAt: Date.now() - 60_000 })
  const closedRes = await turnIn(closed.id, closed.scope)
  expect(closedRes.status).toBe(409)
  expect((await closedRes.json()).code).toBe('assignment_closed')
})

it('counts the group members on the page at turn in', async () => {
  const { scope, id } = await page('Group')
  await H.grants.POST(
    req(`pages/${id}/grants?${scope}`, 'POST', { principalId: 'ann', level: 'edit' }),
    ctx(id),
  )
  const body = await (await turnIn(id, scope)).json()
  expect(body.submission.memberIds).toContain('ann')

  const later = await page('Group later')
  await H.grants.POST(
    req(`pages/${later.id}/grants?${later.scope}`, 'POST', { principalId: 'ann', level: 'edit' }),
    ctx(later.id),
  )
  const turned = await (await turnIn(later.id, later.scope)).json()
  await H.grants.POST(
    req(`pages/${later.id}/grants?${later.scope}`, 'POST', { principalId: 'cat', level: 'view' }),
    ctx(later.id),
  )
  expect(turned.submission.memberIds).not.toContain('cat')
})

it('reopens, keeps the old copy and takes a second attempt', async () => {
  const { scope, id } = await page('Reopened')
  const first = await (await turnIn(id, scope)).json()
  const reopened = await act(scope, { action: 'reopen', submissionId: first.submission.id })
  expect(reopened.status).toBe(200)
  expect((await reopened.json()).keepsCopy).toBe(true)
  const second = await turnIn(id, scope)
  expect(second.status).toBe(201)
  expect((await second.json()).submission.attemptNo).toBe(2)
})

it('withdraws until the teacher opens it, then refuses', async () => {
  const { scope, id } = await page('Withdrawn essay', { teacherIds: ['teacher'] })
  const first = await (await turnIn(id, scope)).json()
  const withdrawn = await H.withdraw.POST(
    req(`submissions/${first.submission.id}/withdraw?${scope}`, 'POST', {}),
    ctx(first.submission.id),
  )
  expect(withdrawn.status).toBe(200)
  const body = await withdrawn.json()
  expect(body.submission.state).toBe('withdrawn')
  expect(body.logged.kind).toBe('submission.withdrawn')

  const other = await page('Opened')
  const second = await (await turnIn(other.id, other.scope)).json()
  await act(other.scope, { action: 'open', submissionId: second.submission.id })
  const refused = await H.withdraw.POST(
    req(`submissions/${second.submission.id}/withdraw?${other.scope}`, 'POST', {}),
    ctx(second.submission.id),
  )
  expect(refused.status).toBe(409)
})

it('splits the credit by hand and shares an example only with consent', async () => {
  const { scope, id } = await page('Credit')
  await H.grants.POST(
    req(`pages/${id}/grants?${scope}`, 'POST', { principalId: 'ann', level: 'edit' }),
    ctx(id),
  )
  const first = await (await turnIn(id, scope)).json()
  const split = await act(scope, {
    action: 'split',
    submissionId: first.submission.id,
    weights: { [ownerActorId()]: 1, ann: 3 },
  })
  expect(split.status).toBe(200)
  expect((await split.json()).submission.credit).toEqual([
    { memberId: ownerActorId(), share: 0.25 },
    { memberId: 'ann', share: 0.75 },
  ])

  const no = await act(scope, {
    action: 'share-example',
    submissionId: first.submission.id,
    memberConsent: false,
  })
  expect(no.status).toBe(403)
  const yes = await act(scope, {
    action: 'share-example',
    submissionId: first.submission.id,
    memberConsent: true,
  })
  expect(yes.status).toBe(200)
  expect((await yes.json()).frozen.markdown).toContain('The argument.')
})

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
    attemptNo: number
    openedAt: number | null
    reopenedAt: number | null
    credit: unknown
  }>

it('checks the newest attempt, so a third turn in is refused while attempt 2 is open (5673)', async () => {
  const { scope, id } = await page('Attempts')
  const one = await (await turnIn(id, scope)).json()
  expect((await act(scope, { action: 'reopen', submissionId: one.submission.id })).status).toBe(200)
  // The clock must move so attempt 2 is newer than attempt 1 even on a coarse timer.
  await new Promise((resolve) => setTimeout(resolve, 5))
  const twoRes = await turnIn(id, scope)
  expect(twoRes.status).toBe(201)
  const two = await twoRes.json()
  expect(two.submission.attemptNo).toBe(2)

  // Attempt 2 is turned in and not reopened: a third turn in is refused.
  const third = await turnIn(id, scope)
  expect(third.status).toBe(409)
  expect((await third.json()).code).toBe('turn_in.exists')

  // Reopening attempt 2 makes the next one attempt 3, not a second attempt 2.
  expect((await act(scope, { action: 'reopen', submissionId: two.submission.id })).status).toBe(200)
  await new Promise((resolve) => setTimeout(resolve, 5))
  const threeRes = await turnIn(id, scope)
  expect(threeRes.status).toBe(201)
  expect((await threeRes.json()).submission.attemptNo).toBe(3)
  const attempts = (await listed(scope)).map((row) => row.attemptNo).sort()
  expect(attempts).toEqual([1, 2, 3])
})

it('refuses a submission from another workspace on open, reopen, split and share-example (5673)', async () => {
  const mine = await page('Theirs')
  const other = await page('Intruder')
  const made = await (await turnIn(mine.id, mine.scope)).json()
  const submissionId = made.submission.id as string

  const attempts: Record<string, unknown>[] = [
    { action: 'open', submissionId },
    { action: 'reopen', submissionId },
    { action: 'split', submissionId, weights: { [ownerActorId()]: 1 } },
    { action: 'share-example', submissionId, memberConsent: true },
  ]
  for (const body of attempts) {
    const res = await act(other.scope, body)
    expect(res.status, String(body.action)).toBe(404)
    expect((await res.json()).code).toBe('submission.not_found')
  }
  // The same submission id under another assignment id is refused too.
  const wrong = 'essay-2'
  for (const body of attempts) {
    const res = await H.submissions.POST(
      req(`assignments/${wrong}/submissions?${mine.scope}`, 'POST', body),
      ctx(wrong),
    )
    expect(res.status, `assignment ${String(body.action)}`).toBe(404)
  }
  // The row in its own workspace is untouched.
  const [row] = await listed(mine.scope)
  expect(row.openedAt).toBeNull()
  expect(row.reopenedAt).toBeNull()
  expect(row.credit).toBeNull()

  // Attempts are counted per workspace: the other workspace's first turn in is attempt 1.
  const theirs = await turnIn(other.id, other.scope)
  expect(theirs.status).toBe(201)
  expect((await theirs.json()).submission.attemptNo).toBe(1)
})

it('lets only a teacher of the submission open, reopen or split it (5673)', async () => {
  const { scope, id } = await page('Not a teacher', { teacherIds: ['teacher'] })
  // The caller turned this in and is not among its teachers.
  const made = await (await turnIn(id, scope)).json()
  const submissionId = made.submission.id as string
  for (const body of [
    { action: 'open', submissionId },
    { action: 'reopen', submissionId },
    { action: 'split', submissionId, weights: { [ownerActorId()]: 1 } },
  ]) {
    const res = await act(scope, body)
    expect(res.status, String(body.action)).toBe(403)
    expect((await res.json()).code).toBe('submission.teacher_only')
  }
  const [row] = await listed(scope)
  expect(row.openedAt).toBeNull()
  expect(row.reopenedAt).toBeNull()
  expect(row.credit).toBeNull()
  // The caller is a member of it, so sharing it as an example is allowed.
  const shared = await act(scope, { action: 'share-example', submissionId, memberConsent: true })
  expect(shared.status).toBe(200)
  // The member can still withdraw, because nobody opened it.
  const withdrawn = await H.withdraw.POST(
    req(`submissions/${submissionId}/withdraw?${scope}`, 'POST', {}),
    ctx(submissionId),
  )
  expect(withdrawn.status).toBe(200)
})
