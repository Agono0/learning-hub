/**
 * A teacher's review removal stays on the page the request named (#2421).
 *
 * `POST /api/pages/[id]/peer-reviews` takes `reviewId` from the body for its `remove` action. The
 * other actions compare the round's `pageId` to the page the path named, which `scopedPage` already
 * resolved in the caller's workspace; `remove` did not, so an id from another page - in another
 * workspace - was deleted from that page's console. The removal now resolves the review to its round
 * and refuses a round that is not this page's.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'peer-review-remove-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  reviews: typeof import('@/server/handlers/pages/[id]/peer-reviews/route')
}
let dbm: typeof import('@learning-hub/db')

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const rubric = [{ name: 'Clarity' }, { name: 'Evidence' }]
const scores = [
  { index: 0, score: 3 },
  { index: 1, score: 4 },
]

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    reviews: await import('@/server/handlers/pages/[id]/peer-reviews/route'),
  }
})

/** A workspace with one page in it, and the query string its routes take. */
async function page(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const created = await (
    await H.pages.POST(req(`pages?workspaceId=${workspace.id}`, 'POST', { title: 'Draft' }))
  ).json()
  return { scope: `workspaceId=${workspace.id}`, id: created.page.id as string }
}

const post = (target: { id: string; scope: string }, body: unknown) =>
  H.reviews.POST(req(`pages/${target.id}/peer-reviews?${target.scope}`, 'POST', body), ctx(target.id))

/** Ask for a review on a page and save one draft, so a review row exists to remove. */
async function reviewOn(target: { id: string; scope: string }) {
  const asked = await post(target, { action: 'request', reviewerIds: ['bob'], rubric })
  expect(asked.status).toBe(201)
  const roundId = ((await asked.json()) as { request: { id: string } }).request.id
  const drafted = await post(target, { action: 'draft', requestId: roundId, scores })
  expect(drafted.status).toBe(200)
  const reviewId = ((await drafted.json()) as { review: { id: string } }).review.id
  return { roundId, reviewId }
}

describe('a teacher removing a review', () => {
  it('cannot remove a review that belongs to another page, and the row survives', async () => {
    const mine = await page('Mine')
    const other = await page('Other')
    const foreign = await reviewOn(other)

    const res = await post(mine, {
      action: 'remove',
      reviewId: foreign.reviewId,
      asTeacher: true,
    })
    expect(res.status).toBe(404)
    expect(dbm.listPeerReviews(foreign.roundId)).toHaveLength(1)
  })

  it('removes a review on the page it was asked about, which is the control', async () => {
    const mine = await page('Mine too')
    const own = await reviewOn(mine)

    const res = await post(mine, { action: 'remove', reviewId: own.reviewId, asTeacher: true })
    expect(res.status).toBe(200)
    expect(((await res.json()) as { removed: boolean }).removed).toBe(true)
    expect(dbm.listPeerReviews(own.roundId)).toHaveLength(0)
  })
})
