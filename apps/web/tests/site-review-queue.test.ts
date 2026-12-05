/**
 * The owner's review queue (spec 14.4 SIT-008): the site answer names the pages whose check is
 * owed, oldest first, and the panel shows each one with its state and the check itself.
 *
 * Driven against a temp SQLite database through the real routes, so the queue under test is the
 * one real rows produce, not a list the test wrote. A page checked and left past its interval is
 * stale; a page never checked is unverified; a page checked just now leaves the queue.
 */
import { eq } from 'drizzle-orm'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { beforeAll, describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { SiteReviewQueue } from '../src/components/sites/SiteReviewQueue'
import type { SiteReviewRowView } from '../src/lib/sites-api'
import { ownerActorId, ownerHeaders, seatOwnerIn } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-site-review-')), 'review.db')

const DAY = 86_400_000
const url = (p: string) => `http://localhost${p}`
const owner = (p: string, init: RequestInit = {}) =>
  new Request(url(p), {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const json = (body: unknown) => ({
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en').t

type Store = typeof import('@learning-hub/db')
type Handlers = {
  sites: typeof import('@/server/handlers/sites/route')
  site: typeof import('@/server/handlers/sites/[id]/route')
  pages: typeof import('@/server/handlers/sites/[id]/pages/route')
  verify: typeof import('@/server/handlers/sites/[id]/pages/[pageId]/verify/route')
  page: typeof import('@/server/handlers/pages/[id]/route')
}

let store: Store
let H: Handlers
let workspaceId = ''
let siteId = ''
let rootId = ''
let setupId = ''
let billingId = ''
let intervalId = ''

const queue = async (): Promise<SiteReviewRowView[]> => {
  const res = await H.site.GET(owner(`/api/sites/${siteId}`))
  expect(res.status).toBe(200)
  return ((await res.json()) as { review: SiteReviewRowView[] }).review
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    sites: await import('@/server/handlers/sites/route'),
    site: await import('@/server/handlers/sites/[id]/route'),
    pages: await import('@/server/handlers/sites/[id]/pages/route'),
    verify: await import('@/server/handlers/sites/[id]/pages/[pageId]/verify/route'),
    page: await import('@/server/handlers/pages/[id]/route'),
  }
  const workspace = store.createPageWorkspace('Review queue')
  workspaceId = workspace.id
  // The owner routes check the seat against the auth workspace table, which the page
  // workspace helper does not fill.
  await seatOwnerIn(workspace.id)
  rootId = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Handbook',
    markdown: 'Start here.',
  }).id
  setupId = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Setup',
    markdown: 'Install it step by step.',
    parentId: rootId,
  }).id
  billingId = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Billing',
    markdown: 'Invoices and receipts.',
    parentId: rootId,
  }).id
  intervalId = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Shipping',
    markdown: 'Packing and postage.',
    parentId: rootId,
  }).id
  const created = await H.sites.POST(
    owner('/api/sites', {
      method: 'POST',
      ...json({ workspaceId: workspace.id, rootPageId: rootId, title: 'Wiki' }),
    }),
  )
  siteId = ((await created.json()) as { site: { id: string } }).site.id
  const pagesRes = await H.pages.POST(
    owner(`/api/sites/${siteId}/pages`, {
      method: 'POST',
      ...json({
        pages: [
          { pageId: rootId, position: 0, includeChildren: false },
          { pageId: setupId, position: 1, includeChildren: false },
          { pageId: billingId, position: 2, includeChildren: false },
          { pageId: intervalId, position: 3, includeChildren: false },
        ],
      }),
    }),
  )
  expect(pagesRes.status).toBe(200)
  store.sitesRepo.setSiteEditors(siteId, [ownerActorId()])
  // The fixture's clock: Setup was last written before it was checked, so the check is of the page
  // as it stands and only the 180-day interval decides that it is stale.
  store
    .getDb()
    .update(store.workspacePages)
    .set({ updatedAt: Date.now() - 300 * DAY })
    .where(eq(store.workspacePages.id, setupId))
    .run()
  // Checked long enough ago that the default 180-day interval has passed: stale, not verified.
  store.sitesRepo.verifySitePage(siteId, setupId, ownerActorId(), Date.now() - 200 * DAY)
  // Shipping was written before its check and checked 40 days ago: inside the 180-day default, so
  // it is not in the queue until its own interval is set to something shorter.
  store
    .getDb()
    .update(store.workspacePages)
    .set({ updatedAt: Date.now() - 100 * DAY })
    .where(eq(store.workspacePages.id, intervalId))
    .run()
  store.sitesRepo.verifySitePage(siteId, intervalId, ownerActorId(), Date.now() - 40 * DAY)
})

describe('the review queue the site answer carries (SIT-008)', () => {
  it('names the pages whose check is owed, oldest first, with the age of each', async () => {
    const rows = await queue()
    expect(rows.map((row) => row.pageId)).toEqual([setupId, rootId, billingId])
    expect(rows[0]).toMatchObject({ title: 'Setup', state: 'stale', ageDays: 200 })
    expect(rows[1]).toMatchObject({ title: 'Handbook', state: 'unverified', ageDays: null })
    expect(rows[2]).toMatchObject({ title: 'Billing', state: 'unverified', ageDays: null })
  })

  it('drops a page from the queue once an editor checks it', async () => {
    const res = await H.verify.POST(
      owner(`/api/sites/${siteId}/pages/${billingId}/verify`, { method: 'POST' }),
    )
    expect(res.status).toBe(200)
    const rows = await queue()
    expect(rows.map((row) => row.pageId)).toEqual([setupId, rootId])
  })

  it('shows each owed page with its state, its age and the check itself', async () => {
    const rows = await queue()
    const page = html(
      React.createElement(SiteReviewQueue, {
        rows,
        t,
        onVerify: () => {},
        onSetInterval: () => {},
      }),
    )
    expect(page).toContain('Pages needing a check')
    expect(page).toContain('2 pages are waiting')
    expect(page).toContain('Setup')
    expect(page).toContain('Past its review date')
    expect(page).toContain('checked 200 days ago')
    expect(page).toContain('Never checked')
    expect(page).toContain('no check yet')
    expect(page).toContain('Mark as checked')
  })

  it('brings a checked page back once its body is saved, and says why', async () => {
    const saved = await H.page.PATCH(
      owner(`/api/pages/${billingId}?workspaceId=${workspaceId}`, {
        method: 'PATCH',
        ...json({ markdown: 'Invoices and receipts, revised.' }),
      }),
      { params: Promise.resolve({ id: billingId }) },
    )
    expect(saved.status).toBe(200)
    const rows = await queue()
    const billing = rows.find((row) => row.pageId === billingId)
    expect(billing).toMatchObject({ title: 'Billing', state: 'needs_review' })
    const page = html(
      React.createElement(SiteReviewQueue, {
        rows,
        t,
        onVerify: () => {},
        onSetInterval: () => {},
      }),
    )
    expect(page).toContain('Changed since its check')
    expect(page).toContain('Changing the words, a block, the title, the icon or the cover')
  })

  it('ages a page against the interval the owner sets, not the site default', async () => {
    // Inside the 180-day default, so nothing is owed yet.
    expect((await queue()).map((row) => row.pageId)).not.toContain(intervalId)
    const saved = await H.verify.PATCH(
      owner(`/api/sites/${siteId}/pages/${intervalId}/verify`, {
        method: 'PATCH',
        ...json({ intervalDays: 30 }),
      }),
    )
    expect(saved.status).toBe(200)
    const rows = await queue()
    const shipping = rows.find((row) => row.pageId === intervalId)
    expect(shipping).toMatchObject({ title: 'Shipping', state: 'stale', ageDays: 40 })
    expect(shipping?.intervalDays).toBe(30)
    const page = html(
      React.createElement(SiteReviewQueue, {
        rows,
        t,
        onVerify: () => {},
        onSetInterval: () => {},
      }),
    )
    expect(page).toContain('Check every (days)')
    expect(page).toContain('value="30"')
  })

  it('refuses an interval that is not a real number of days and keeps the stored one', async () => {
    const refused = await H.verify.PATCH(
      owner(`/api/sites/${siteId}/pages/${intervalId}/verify`, {
        method: 'PATCH',
        ...json({ intervalDays: 0 }),
      }),
    )
    expect(refused.status).toBe(422)
    const shipping = (await queue()).find((row) => row.pageId === intervalId)
    expect(shipping?.intervalDays).toBe(30)
  })

  it('says so plainly when nothing is owed', () => {
    const page = html(
      React.createElement(SiteReviewQueue, {
        rows: [],
        t,
        onVerify: () => {},
        onSetInterval: () => {},
      }),
    )
    expect(page).toContain('Every published page has been checked')
    expect(page).not.toContain('Mark as checked')
  })
})
