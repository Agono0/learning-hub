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

async function page(name = 'Coursework') {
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
  return {
    workspaceId: workspace.id as string,
    scope: `workspaceId=${workspace.id}`,
    id: created.page.id as string,
  }
}

const assignment = 'essay-1'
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
  const first = await turnIn(id, scope, { teacherIds: ['teacher'] })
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
  const late = await page('Late')
  const lateBody = await (await turnIn(late.id, late.scope, { dueAt: Date.now() - 60_000 })).json()
  expect(lateBody.submission.late).toBe(true)

  const closed = await page('Closed')
  const closedRes = await turnIn(closed.id, closed.scope, { closesAt: Date.now() - 60_000 })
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
  const { scope, id } = await page('Withdrawn')
  const first = await (await turnIn(id, scope, { teacherIds: ['teacher'] })).json()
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
