/**
 * A page the publish gate cannot read blocks the publish, and says it is unread (#3196 row 3).
 *
 * The gate reads each page's stored markdown to hash the version the review rule is judged against.
 * When that read throws, the page cannot be shown to satisfy its rule, and the two answers the route
 * could give - treat it as blocking, or drop it and publish - are not equally safe: dropping it
 * publishes a site without evaluating the page at all. The catch in
 * `server/handlers/sites/[id]/publish/route.ts` answers `unread: true` and the page blocks; this
 * test is what stops a later change from quietly picking the other answer, which is the regression
 * the row names.
 *
 * The read is made to throw for one page id rather than by deleting the row, because the throw is
 * the input this row is about: a storage error, not a missing page. Everything else in the module is
 * the real one, so the fixtures are real pages with a real rule.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it, vi } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'publish-unread-')), 'gate.db')

const unreadable = vi.hoisted(() => ({ pageId: '' }))

vi.mock('@learning-hub/db/repos/pages', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@learning-hub/db/repos/pages')>()
  return {
    ...actual,
    getStoredPage: (pageId: string, workspaceId: string) => {
      if (pageId === unreadable.pageId) throw new Error('stored page read failed')
      return actual.getStoredPage(pageId, workspaceId)
    },
  }
})

const url = (p: string) => `http://localhost${p}`
const owner = (p: string, init: RequestInit = {}) =>
  new Request(url(p), { ...init, headers: { ...ownerHeaders() } })
const json = (body: unknown) => ({
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

let store: typeof import('@learning-hub/db')
let H: {
  sites: typeof import('@/server/handlers/sites/route')
  publish: typeof import('@/server/handlers/sites/[id]/publish/route')
}

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    sites: await import('@/server/handlers/sites/route'),
    publish: await import('@/server/handlers/sites/[id]/publish/route'),
  }
})

async function setupWithRule(name: string) {
  const workspace = store.createPageWorkspace(name)
  const root = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Handbook',
    markdown: 'Welcome in.',
  })
  const created = await (
    await H.sites.POST(
      owner('/api/sites', {
        method: 'POST',
        ...json({ workspaceId: workspace.id, rootPageId: root.id, title: 'Handbook' }),
      }),
    )
  ).json()
  // The site is created with its root page included, which is the page this test makes unreadable.
  const siteId: string = created.site.id
  store.saveReviewRule({
    id: `rule-unread-${name}`,
    pageId: root.id,
    requiredApprovals: 1,
    reviewerIds: [root.createdBy ?? 'someone-else'],
    selfApproval: false,
    createdBy: root.createdBy ?? 'someone-else',
  })
  return { workspace, root, siteId }
}

it('refuses the publish and names the page it could not read', async () => {
  const { root, siteId } = await setupWithRule('a')
  unreadable.pageId = root.id
  const res = await H.publish.POST(
    owner(`/api/sites/${siteId}/publish`, { method: 'POST' }),
    ctx(siteId),
  )
  expect(res.status).toBe(409)
  const body = await res.json()
  expect(body.detail.messageId).toBe('approvals.publish.blocked')
  expect(body.detail.pages).toEqual([expect.objectContaining({ pageId: root.id, unread: true })])
})
