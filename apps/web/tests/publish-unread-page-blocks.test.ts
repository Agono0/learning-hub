/**
 * A page whose stored version cannot be read does not publish the site as if it were approved.
 *
 * The publish route maps each page of the site to "blocking" or "not blocking". The read that
 * decides it (`getStoredPage(...).markdown`, hashed for the approval comparison) sat in a `try`
 * whose `catch` answered `null`, and the filter below reads `null` as "this page does not block
 * publishing". So a page the gate could not resolve was dropped from the list and the site
 * published without that page being evaluated for approval - and every test stayed green, because
 * every fixture page resolves.
 *
 * An unread page cannot be shown to satisfy its rule, so it blocks and is named with `unread: true`
 * so the screen can say why it is waiting.
 *
 * Refs #3196 (row 3).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'publish-unread-')), 'gate.db')

/** The page whose stored version this file makes unreadable. Read at request time. */
const unreadable = vi.hoisted(() => ({ pageId: '' }))

// Mocked where the publish route imports it. #4814 (5e81df2a2) moved that import off the
// `@learning-hub/db` index and onto this deep module, so a mock on the index stopped intercepting:
// the real read succeeded, the page looked readable, and the route reported it as `unread: false`
// with its rule unsatisfied - the row the assertion below rejects.
vi.mock('@learning-hub/db/repos/pages', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/pages')>()
  return {
    ...real,
    getStoredPage: (pageId: string, workspaceId: string) => {
      if (pageId === unreadable.pageId) throw new Error('the stored version could not be read')
      return real.getStoredPage(pageId, workspaceId)
    },
  }
})

const MEMBER = 'actor-reviewer-unread'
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

let store: typeof import('@learning-hub/db')
let H: {
  sites: typeof import('@/server/handlers/sites/route')
  pages: typeof import('@/server/handlers/sites/[id]/pages/route')
  publish: typeof import('@/server/handlers/sites/[id]/publish/route')
}

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    sites: await import('@/server/handlers/sites/route'),
    pages: await import('@/server/handlers/sites/[id]/pages/route'),
    publish: await import('@/server/handlers/sites/[id]/publish/route'),
  }
})

async function setup(name: string) {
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
  const siteId: string = created.site.id
  await H.pages.POST(
    owner(`/api/sites/${siteId}/pages`, { method: 'POST', ...json({ pageIds: [root.id] }) }),
    ctx(siteId),
  )
  return { workspace, root, siteId }
}

const publish = (siteId: string) =>
  H.publish.POST(owner(`/api/sites/${siteId}/publish`, { method: 'POST' }), ctx(siteId))

describe('a page the approval gate cannot read', () => {
  it('blocks the publish and is named as unread, instead of being dropped', async () => {
    const { root, siteId } = await setup('Gate unread')
    store.saveReviewRule({
      id: 'rule-unread',
      pageId: root.id,
      requiredApprovals: 1,
      reviewerIds: [ownerActorId(), MEMBER],
      selfApproval: false,
      createdBy: ownerActorId(),
    })
    unreadable.pageId = root.id

    const res = await publish(siteId)
    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.detail.messageId).toBe('approvals.publish.blocked')
    expect(body.detail.pages).toEqual([
      expect.objectContaining({ pageId: root.id, unread: true, approved: 0 }),
    ])
  })

  it('publishes once the page can be read and its rule is satisfied', async () => {
    const { root, siteId } = await setup('Gate read again')
    store.saveReviewRule({
      id: 'rule-read-again',
      pageId: root.id,
      requiredApprovals: 1,
      reviewerIds: [ownerActorId(), MEMBER],
      selfApproval: false,
      createdBy: ownerActorId(),
    })
    unreadable.pageId = root.id
    expect((await publish(siteId)).status).toBe(409)

    unreadable.pageId = ''
    const hash = store.getStoredPage(root.id, store.sitesRepo.getSite(siteId)!.workspaceId).markdown
    store.recordReviewApproval({
      id: 'appr-read-again',
      pageId: root.id,
      versionHash: (await import('@learning-hub/core/history/snapshots')).hashText(hash),
      reviewerId: MEMBER,
      authorId: ownerActorId(),
      decision: 'approved',
    })
    expect((await publish(siteId)).status).toBe(200)
  })
})
