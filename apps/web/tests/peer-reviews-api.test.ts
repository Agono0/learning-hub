/**
 * Peer review of a shared page over HTTP (spec 09 COL-1070 to COL-1075): the route guards, the
 * request, the rubric, a reviewer's draft and submission, withdrawal, and a teacher's removal.
 */
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'reviews-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  reviews: typeof import('@/server/handlers/pages/[id]/peer-reviews/route')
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
    reviews: await import('@/server/handlers/pages/[id]/peer-reviews/route'),
  }
})

async function page(name = 'Reviewed') {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const created = await (
    await H.pages.POST(req(`pages?workspaceId=${workspace.id}`, 'POST', { title: 'Draft' }))
  ).json()
  return { scope: `workspaceId=${workspace.id}`, id: created.page.id as string }
}

const post = (id: string, scope: string, body: unknown) =>
  H.reviews.POST(req(`pages/${id}/peer-reviews?${scope}`, 'POST', body), ctx(id))

const rubric = [{ name: 'Clarity' }, { name: 'Evidence' }]

it('refuses an anonymous caller', async () => {
  const { scope, id } = await page()
  const res = await H.reviews.GET(anonymous(`pages/${id}/reviews?${scope}`), ctx(id))
  expect(res.status).toBe(401)
  const written = await H.reviews.POST(
    anonymous(`pages/${id}/reviews?${scope}`, 'POST', {
      action: 'request',
      reviewerIds: ['bob'],
      rubric,
    }),
    ctx(id),
  )
  expect(written.status).toBe(401)
})

it('answers 404 for a page read under another workspace', async () => {
  const mine = await page('Mine')
  const other = await page('Other')
  const res = await H.reviews.GET(req(`pages/${mine.id}/reviews?${other.scope}`), ctx(mine.id))
  expect(res.status).toBe(404)
  const bad = await H.reviews.GET(
    req(`pages/${mine.id}/reviews?workspaceId=elsewhere`),
    ctx(mine.id),
  )
  expect(bad.status).toBe(400)
})

it('asks classmates to review, with comment access only', async () => {
  const { scope, id } = await page()
  const res = await post(id, scope, {
    action: 'request',
    reviewerIds: ['bob', 'cat'],
    mode: 'anonymous',
    rubric,
  })
  expect(res.status).toBe(201)
  const body = await res.json()
  expect(body.level).toBe('comment')
  expect(body.reviewers).toEqual(['bob', 'cat'])
  const listed = await (await H.reviews.GET(req(`pages/${id}/reviews?${scope}`), ctx(id))).json()
  expect(listed.requests).toHaveLength(1)
  expect(listed.requests[0].request.mode).toBe('anonymous')
})

it('refuses a request that names the author or nobody', async () => {
  const { scope, id } = await page()
  expect((await post(id, scope, { action: 'request', reviewerIds: [], rubric })).status).toBe(400)
  const self = await post(id, scope, { action: 'request', reviewerIds: [ownerActorId()], rubric })
  expect(self.status).toBe(422)
  expect((await self.json()).code).toBe('reviews.self')
})

it('keeps the rubric editable until the first review is submitted', async () => {
  const { scope, id } = await page()
  const created = await (
    await post(id, scope, { action: 'request', reviewerIds: ['bob'], rubric })
  ).json()
  const requestId = created.request.id as string
  const edited = await post(id, scope, {
    action: 'rubric',
    requestId,
    rubric: [{ name: 'Clarity' }, { name: 'Evidence' }, { name: 'Tone' }],
  })
  expect(edited.status).toBe(200)
  expect((await edited.json()).view.request.rubric).toHaveLength(3)

  expect(
    (await post(id, scope, { action: 'draft', requestId, scores: [{ index: 0, score: 3 }] }))
      .status,
  ).toBe(200)
  expect((await post(id, scope, { action: 'submit', requestId })).status).toBe(422)

  const complete = await post(id, scope, {
    action: 'draft',
    requestId,
    scores: [
      { index: 0, score: 3 },
      { index: 1, score: 4 },
      { index: 2, score: 2 },
    ],
  })
  expect(complete.status).toBe(200)
  expect((await post(id, scope, { action: 'submit', requestId })).status).toBe(200)

  const fixed = await post(id, scope, { action: 'rubric', requestId, rubric })
  expect(fixed.status).toBe(409)
})

it('lets a reviewer withdraw before the author opens it, and not after', async () => {
  const { scope, id } = await page()
  const created = await (
    await post(id, scope, { action: 'request', reviewerIds: ['bob'], rubric })
  ).json()
  const requestId = created.request.id as string
  await post(id, scope, {
    action: 'draft',
    requestId,
    scores: [
      { index: 0, score: 3 },
      { index: 1, score: 2 },
    ],
  })
  await post(id, scope, { action: 'submit', requestId })
  const opened = await post(id, scope, { action: 'open', requestId, reviewerId: ownerActorId() })
  expect(opened.status).toBe(200)
  const withdrawn = await post(id, scope, { action: 'withdraw', requestId })
  expect(withdrawn.status).toBe(409)
})

it('ends reviewer access when the author cancels', async () => {
  const { scope, id } = await page()
  const created = await (
    await post(id, scope, { action: 'request', reviewerIds: ['bob'], rubric })
  ).json()
  const requestId = created.request.id as string
  const cancelled = await post(id, scope, { action: 'cancel', requestId })
  expect(cancelled.status).toBe(200)
  expect((await cancelled.json()).accessEnded).toBe(true)
  expect((await post(id, scope, { action: 'draft', requestId, scores: [] })).status).toBe(409)
})

it('lets only a teacher remove a review, and logs it', async () => {
  const { scope, id } = await page()
  const created = await (
    await post(id, scope, { action: 'request', reviewerIds: ['bob'], rubric })
  ).json()
  const requestId = created.request.id as string
  const drafted = await (
    await post(id, scope, {
      action: 'draft',
      requestId,
      scores: [
        { index: 0, score: 3 },
        { index: 1, score: 2 },
      ],
    })
  ).json()
  const reviewId = drafted.review.id as string
  expect((await post(id, scope, { action: 'remove', reviewId })).status).toBe(403)
  const removed = await post(id, scope, { action: 'remove', reviewId, asTeacher: true })
  expect(removed.status).toBe(200)
  expect((await removed.json()).logged.kind).toBe('review.removed')
})

it('answers 404 for a review request on another page', async () => {
  const first = await page('One')
  const second = await page('Two')
  const created = await (
    await post(first.id, first.scope, { action: 'request', reviewerIds: ['bob'], rubric })
  ).json()
  const res = await post(second.id, second.scope, {
    action: 'rubric',
    requestId: created.request.id,
    rubric,
  })
  expect(res.status).toBe(404)
})
