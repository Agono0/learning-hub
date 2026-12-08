/**
 * Review rules and approvals routes (spec 09 COL-038). Both need the owner session, answer 404 for a
 * page in another workspace, and the approval binds to the page's current version.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, createVerifiedSession } from '@learning-hub/db'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'appr-api-')), 'api.db')

const MEMBER = 'actor-reviewer-1'
/** A session for a member, the way the app issues one: a real row and a real token. */
function memberHeaders(workspaceId: string, actorId = MEMBER): Record<string, string> {
  const session = createVerifiedSession({
    actorId,
    kind: 'browser',
    deviceLabel: 'test',
    workspaceId,
  })
  return {
    cookie: `lh_session=${encodeURIComponent(session.token)}`,
    host: 'localhost',
    'sec-fetch-site': 'same-origin',
  }
}
const workspaceOf = (scope: string) => scope.replace('workspaceId=', '')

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
      reviewerIds: [ownerActorId()],
      selfApproval: true,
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
          req(`reviews/approvals?${scope}`, 'POST', { pageId: page.id, decision: 'approved' }, {}),
        )
      ).status,
    ).toBe(401)
  })

  it('saves a rule and reports the page unsatisfied until the reviewer approves', async () => {
    const { scope, page } = await setup()
    expect((await saveRule(scope, page.id)).status).toBe(201)
    const before = await (await H.rules.GET(req(`reviews/rules?${scope}&pageId=${page.id}`))).json()
    expect(before.rule).toMatchObject({ requiredApprovals: 1, reviewerIds: [ownerActorId()] })
    expect(before.status).toMatchObject({ satisfied: false, blocksPublish: true })

    const approved = await H.approvals.POST(
      req(`reviews/approvals?${scope}`, 'POST', {
        pageId: page.id,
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

  it('refuses a signed-in person who is not a reviewer, and a rejection with no comment', async () => {
    const { scope, page } = await setup('Approvals refusals')
    await saveRule(scope, page.id, {
      reviewerIds: ['actor-other-1', 'actor-other-2'],
      selfApproval: true,
    })
    const post = (body: Record<string, unknown>) =>
      H.approvals.POST(req(`reviews/approvals?${scope}`, 'POST', { pageId: page.id, ...body }))
    expect((await post({ decision: 'approved' })).status).toBe(403)
    await saveRule(scope, page.id, { reviewerIds: [ownerActorId()], selfApproval: true })
    expect((await post({ decision: 'rejected' })).status).toBe(403)
    expect((await post({ decision: 'rejected', comment: 'Needs a source' })).status).toBe(201)
  })

  it('the author does not approve their own page unless the rule allows it', async () => {
    const { scope, page } = await setup('Approvals self')
    await saveRule(scope, page.id, { reviewerIds: [ownerActorId()], selfApproval: false })
    const res = await H.approvals.POST(
      req(`reviews/approvals?${scope}`, 'POST', { pageId: page.id, decision: 'approved' }),
    )
    expect(res.status).toBe(403)
  })

  it('records the signed-in reviewer, whatever name the body claims', async () => {
    const { scope, page } = await setup('Approvals identity')
    await saveRule(scope, page.id, {
      reviewerIds: [ownerActorId(), 'actor-other-1'],
      selfApproval: true,
    })
    const res = await H.approvals.POST(
      req(`reviews/approvals?${scope}`, 'POST', {
        pageId: page.id,
        reviewerId: 'actor-other-1',
        decision: 'approved',
      }),
    )
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.approval.reviewerId).toBe(ownerActorId())
    expect(body.status.approved).toEqual([ownerActorId()])
  })

  it("stores a member's own id when a member approves, never 'local'", async () => {
    const { scope, page } = await setup('Approvals member')
    addPageWorkspaceMember({ workspaceId: workspaceOf(scope), principalId: MEMBER, role: 'editor' })
    await saveRule(scope, page.id, { reviewerIds: [MEMBER], selfApproval: false })
    const res = await H.approvals.POST(
      req(
        `reviews/approvals?${scope}`,
        'POST',
        { pageId: page.id, decision: 'approved' },
        memberHeaders(workspaceOf(scope)),
      ),
    )
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.approval.reviewerId).toBe(MEMBER)
    expect(body.approval.reviewerId).not.toBe('local')
    expect(body.status.approved).toEqual([MEMBER])
    expect(body.status).toMatchObject({ satisfied: true, blocksPublish: false })
    const read = await (
      await H.approvals.GET(
        req(
          `reviews/approvals?${scope}&pageId=${page.id}`,
          'GET',
          undefined,
          memberHeaders(workspaceOf(scope)),
        ),
      )
    ).json()
    expect(read.me).toBe(MEMBER)
  })

  it('refuses a member who is not named as a reviewer, and one with no seat', async () => {
    const { scope, page } = await setup('Approvals member refused')
    addPageWorkspaceMember({ workspaceId: workspaceOf(scope), principalId: MEMBER, role: 'editor' })
    await saveRule(scope, page.id, { reviewerIds: [ownerActorId()], selfApproval: true })
    const post = (headers: Record<string, string>) =>
      H.approvals.POST(
        req(
          `reviews/approvals?${scope}`,
          'POST',
          { pageId: page.id, decision: 'approved' },
          headers,
        ),
      )
    expect((await post(memberHeaders(workspaceOf(scope)))).status).toBe(403)
    const outsider = memberHeaders(workspaceOf(scope), 'actor-outsider')
    expect([403, 404]).toContain((await post(outsider)).status)
  })

  it('keeps setting the rule with the owner', async () => {
    const { scope, page } = await setup('Approvals rule owner')
    addPageWorkspaceMember({ workspaceId: workspaceOf(scope), principalId: MEMBER, role: 'editor' })
    const res = await H.rules.POST(
      req(
        `reviews/rules?${scope}`,
        'POST',
        { pageId: page.id, requiredApprovals: 1, reviewerIds: [MEMBER], selfApproval: true },
        memberHeaders(workspaceOf(scope)),
      ),
    )
    expect(res.status).toBeGreaterThanOrEqual(401)
    expect(res.status).toBeLessThan(500)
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
