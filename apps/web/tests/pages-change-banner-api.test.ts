/**
 * The "since you last viewed" banner (spec 04.39 PGS-500, PGS-503).
 *
 * What matters here: a page nobody has opened says nothing, the counts are the ones the versions
 * stored when they were written, a dismissal is per person and lasts only until the next change, and
 * the sentence is Arabic when the reader is reading Arabic.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'changedigest-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  seen: typeof import('@/server/handlers/pages/[id]/seen/route')
  changes: typeof import('@/server/handlers/pages/[id]/changes/route')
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
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

let workspaceId = ''
let pageId = ''

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    seen: await import('@/server/handlers/pages/[id]/seen/route'),
    changes: await import('@/server/handlers/pages/[id]/changes/route'),
  }
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Digest' }))
  ).json()
  workspaceId = workspace.id
  const { page } = await (
    await H.pages.POST(
      req(`pages?workspaceId=${workspaceId}`, 'POST', { title: 'Plan', markdown: 'One' }),
    )
  ).json()
  pageId = page.id
})

const scope = () => `workspaceId=${workspaceId}`
const getDigest = async (extra = '') =>
  (await H.changes.GET(req(`pages/${pageId}/changes?${scope()}${extra}`), ctx(pageId))).json()

it('says nothing on a page this person has never opened', async () => {
  const body = await getDigest()
  expect(body.digest.decision).toEqual({ show: false, reason: 'first-view' })
  expect(body.digest.summary).toBe('')
  expect(body.lastViewedAt).toBeNull()
})

it('counts what the versions stored and shows the sentence once three blocks changed', async () => {
  await H.seen.POST(req(`pages/${pageId}/seen?${scope()}`, 'POST'), ctx(pageId))
  await wait(5)
  await H.detail.PATCH(
    req(`pages/${pageId}?${scope()}`, 'PATCH', { markdown: 'One\n\nTwo\n\nThree\n\nFour' }),
    ctx(pageId),
  )
  const body = await getDigest()
  expect(body.digest.decision).toEqual({ show: true, reason: 'blocks' })
  expect(body.digest.counts.added).toBeGreaterThanOrEqual(3)
  expect(body.digest.summary).toContain('Added')
})

it('hides when dismissed and comes back when something newer lands', async () => {
  const dismissed = await (
    await H.changes.POST(
      req(`pages/${pageId}/changes?${scope()}`, 'POST', { action: 'dismiss' }),
      ctx(pageId),
    )
  ).json()
  expect(dismissed.ok).toBe(true)
  expect((await getDigest()).digest.decision).toEqual({ show: false, reason: 'dismissed' })
  await wait(5)
  await H.detail.PATCH(
    req(`pages/${pageId}?${scope()}`, 'PATCH', {
      markdown: 'One\n\nTwo\n\nThree\n\nFour\n\nFive\n\nSix',
    }),
    ctx(pageId),
  )
  expect((await getDigest()).digest.decision.show).toBe(true)
})

it('writes the sentence in Arabic when the reader is reading Arabic', async () => {
  await H.seen.POST(req(`pages/${pageId}/seen?${scope()}`, 'POST'), ctx(pageId))
  await wait(5)
  await H.detail.PATCH(
    req(`pages/${pageId}?${scope()}`, 'PATCH', {
      markdown: 'One\n\nTwo\n\nThree\n\nFour\n\nFive\n\nSix\n\nSeven\n\nEight',
    }),
    ctx(pageId),
  )
  const body = await getDigest('&locale=ar&arabicIndicDigits=1')
  expect(body.digest.decision.show).toBe(true)
  expect(body.digest.summary).toMatch(/[\u0600-\u06FF]/)
})

it('refuses an unknown query parameter instead of ignoring it', async () => {
  const res = await H.changes.GET(req(`pages/${pageId}/changes?${scope()}&since=1`), ctx(pageId))
  expect(res.status).toBe(400)
})

it('refuses a dismissal body that is not the one action', async () => {
  const res = await H.changes.POST(
    req(`pages/${pageId}/changes?${scope()}`, 'POST', { action: 'clear' }),
    ctx(pageId),
  )
  expect(res.status).toBe(400)
})
