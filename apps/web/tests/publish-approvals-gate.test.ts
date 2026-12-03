/**
 * Publishing waits for approvals (spec 09 COL-038 rule 5). A site whose page carries an unsatisfied
 * review rule refuses to publish and names the pages that are waiting; a page with no rule, or one
 * whose current version is approved, publishes as before. Editing is never blocked by the gate.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { hashText } from '@learning-hub/core/history/snapshots'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'publish-gate-')), 'gate.db')

const MEMBER = 'actor-reviewer-1'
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

/** The page's current version hash, computed the way the publish route does. */
const hashOf = (pageId: string, workspaceId: string) =>
  hashText(store.getStoredPage(pageId, workspaceId).markdown)

describe('publishing and approvals', () => {
  it('publishes a page with no review rule', async () => {
    const { siteId } = await setup('Gate plain')
    expect((await publish(siteId)).status).toBe(200)
  })

  it('refuses to publish while a rule is unsatisfied, and publishes once approved', async () => {
    const { workspace, root, siteId } = await setup('Gate rule')
    store.saveReviewRule({
      id: 'rule-gate',
      pageId: root.id,
      requiredApprovals: 1,
      reviewerIds: [ownerActorId(), MEMBER],
      selfApproval: false,
      createdBy: ownerActorId(),
    })

    const refused = await publish(siteId)
    expect(refused.status).toBe(409)
    const body = await refused.json()
    expect(body.detail.messageId).toBe('approvals.publish.blocked')
    expect(body.detail.pages).toEqual([
      expect.objectContaining({ pageId: root.id, required: 1, approved: 0 }),
    ])

    // Editing stays open while publishing waits.
    store.updateStoredPage(root.id, workspace.id, { markdown: 'Welcome in, again.' })

    const approved = store.recordReviewApproval({
      id: 'appr-gate',
      pageId: root.id,
      versionHash: hashOf(root.id, workspace.id),
      reviewerId: MEMBER,
      authorId: ownerActorId(),
      decision: 'approved',
    })
    expect(approved.ok).toBe(true)
    expect((await publish(siteId)).status).toBe(200)
  })

  it('waits again after an edit that follows an approval', async () => {
    const { workspace, root, siteId } = await setup('Gate moved on')
    store.saveReviewRule({
      id: 'rule-moved',
      pageId: root.id,
      requiredApprovals: 1,
      reviewerIds: [ownerActorId(), MEMBER],
      selfApproval: false,
      createdBy: ownerActorId(),
    })
    store.recordReviewApproval({
      id: 'appr-moved',
      pageId: root.id,
      versionHash: hashOf(root.id, workspace.id),
      reviewerId: MEMBER,
      authorId: ownerActorId(),
      decision: 'approved',
    })
    store.updateStoredPage(root.id, workspace.id, {
      markdown: 'Welcome in, edited after approval.',
    })
    const refused = await publish(siteId)
    expect(refused.status).toBe(409)
    expect((await refused.json()).detail.pages[0].pageId).toBe(root.id)
  })

  it('answers 401 without an owner session', async () => {
    const { siteId } = await setup('Gate auth')
    const res = await H.publish.POST(
      new Request(url(`/api/sites/${siteId}/publish`), { method: 'POST' }),
      ctx(siteId),
    )
    expect(res.status).toBe(401)
  })
})
