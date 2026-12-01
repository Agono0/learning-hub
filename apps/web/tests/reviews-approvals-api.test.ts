/**
 * Review rules and approvals routes (spec 09 COL-038). Both need the owner session, answer 404 for a
 * page in another workspace, and the approval binds to the page's current version.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'appr-api-')), 'api.db')

let H: {
  rules: typeof import('@/server/handlers/reviews/rules/route')
  approvals: typeof import('@/server/handlers/reviews/approvals/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
}

const req = (path: string, method = 'GET', body?: unknown, headers = ownerHeaders()) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    rules: await import('@/server/handlers/reviews/rules/route'),
    approvals: await import('@/server/handlers/reviews/approvals/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
  }
})

async function setup(name = 'Approvals') {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Plan', markdown: 'Draft' }))
  ).json()
  return { scope, page }
}

const saveRule = (scope: string, pageId: string, over: Record<string, unknown> = {}) =>
  H.rules.POST(
    req(`reviews/rules?${scope}`, 'POST', {
      pageId,
      requiredApprovals: 1,
      reviewerIds: ['nour'],
      ...over,
    }),
  )

describe('/api/reviews/rules and /api/reviews/approvals', () => {
  it('answers 401 without a session', async () => {
    const { scope, page } = await setup()
    expect(
      (await H.rules.GET(req(`reviews/rules?${scope}&pageId=${page.id}`, 'GET', undefined, {})))
        .status,
    ).toBe(401)
    expect(
      (
        await H.approvals.POST(
          req(
            `reviews/approvals?${scope}`,
            'POST',
            { pageId: page.id, reviewerId: 'nour', decision: 'approved' },
            {},
          ),
        )
      ).status,
    ).toBe(401)
  })

  it('saves a rule and reports the page unsatisfied until the reviewer approves', async () => {
    const { scope, page } = await setup()
    expect((await saveRule(scope, page.id)).status).toBe(201)
    const before = await (await H.rules.GET(req(`reviews/rules?${scope}&pageId=${page.id}`))).json()
    expect(before.rule).toMatchObject({ requiredApprovals: 1, reviewerIds: ['nour'] })
    expect(before.status).toMatchObject({ satisfied: false, blocksPublish: true })

    const approved = await H.approvals.POST(
      req(`reviews/approvals?${scope}`, 'POST', {
        pageId: page.id,
        reviewerId: 'nour',
        decision: 'approved',
      }),
    )
    expect(approved.status).toBe(201)
    expect((await approved.json()).status).toMatchObject({ satisfied: true, blocksPublish: false })

    // An edit after approval invalidates it.
    await H.detail.PATCH(
      req(`pages/${page.id}?${scope}`, 'PATCH', { markdown: 'Draft two' }),
      ctx(page.id),
    )
    const after = await (
      await H.approvals.GET(req(`reviews/approvals?${scope}&pageId=${page.id}`))
    ).json()
    expect(after.status).toMatchObject({
      satisfied: false,
      changedSinceApproval: true,
      blocksPublish: true,
    })
  })

  it('refuses a stranger, the author without self approval, and a rejection with no comment', async () => {
    const { scope, page } = await setup('Approvals refusals')
    await saveRule(scope, page.id, { reviewerIds: ['nour', 'sam'] })
    const post = (body: Record<string, unknown>) =>
      H.approvals.POST(req(`reviews/approvals?${scope}`, 'POST', { pageId: page.id, ...body }))
    expect((await post({ reviewerId: 'stranger', decision: 'approved' })).status).toBe(403)
    expect((await post({ reviewerId: 'local', decision: 'approved' })).status).toBe(403)
    expect((await post({ reviewerId: 'nour', decision: 'rejected' })).status).toBe(403)
    expect(
      (await post({ reviewerId: 'nour', decision: 'rejected', comment: 'Needs a source' })).status,
    ).toBe(201)
  })

  it('answers 404 for a page in another workspace', async () => {
    const first = await setup('Approvals one')
    const second = await setup('Approvals two')
    expect((await saveRule(second.scope, first.page.id)).status).toBe(404)
    expect(
      (await H.rules.GET(req(`reviews/rules?${second.scope}&pageId=${first.page.id}`))).status,
    ).toBe(404)
  })
})
