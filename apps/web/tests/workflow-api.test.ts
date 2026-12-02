/**
 * Page workflow API (spec 04.35 PGS-460 to PGS-465): every route needs a principal, the person is
 * always the principal (never a body field), a review moves the status and closes on the votes,
 * refusals carry a code, and a page the workspace does not hold answers 404.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-workflow-api-')), 'workflow.db')

const WS = '01ARZ3NDEKTSV4RRFFQ69G5FAX'
const q = `?workspaceId=${WS}`

type H = Record<string, (req: Request, ctx?: unknown) => Promise<Response>>
let M: Record<string, H>
let owner: TestOwner
const ctx = (id: string, reviewId?: string) => ({ params: Promise.resolve({ id, reviewId }) })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const load = async (name: string, path: string) => [name, (await import(path)) as H] as const
  M = Object.fromEntries(
    await Promise.all([
      load('workflow', '../src/server/handlers/pages/[id]/workflow/route'),
      load('status', '../src/server/handlers/pages/[id]/status/route'),
      load('reviews', '../src/server/handlers/pages/[id]/reviews/route'),
      load('review', '../src/server/handlers/pages/[id]/reviews/[reviewId]/route'),
      load('renew', '../src/server/handlers/pages/[id]/renew/route'),
      load('freshness', '../src/server/handlers/pages/[id]/freshness/route'),
      load('verify', '../src/server/handlers/pages/[id]/verify/route'),
      load('statuses', '../src/server/handlers/pages/statuses/route'),
      load('mine', '../src/server/handlers/pages/reviews/route'),
      load('outdated', '../src/server/handlers/pages/outdated/route'),
    ]),
  )
  const runner = await import('../../../packages/db/src/migrations/runner')
  const migration = await import('../../../packages/db/src/migrations/204-page-workflow')
  migration.pageWorkflowMigration.up(runner.createMigrationContext(db.getRawDb()))
  owner = await makeTestOwner()
  const now = Date.now()
  db.db.insert(db.pageWorkspaces).values({ id: WS, name: 'Workflow API', createdAt: now }).run()
  for (const id of ['page-a', 'page-b'])
    db.db
      .insert(db.workspacePages)
      .values({
        id,
        workspaceId: WS,
        parentId: null,
        kind: 'doc',
        title: id,
        properties: {},
        position: 'a0',
        createdAt: now,
        updatedAt: now,
      })
      .run()
})

const call = (h: string, method: string, path: string, json?: unknown, c?: unknown) =>
  M[h]![method]!(owner.request(path, { method, ...(json === undefined ? {} : { json }) }), c)

describe('Page workflow API', () => {
  it('requires a principal on every route', async () => {
    const bare = (path: string, method: string) =>
      new Request(`http://localhost${path}`, {
        method,
        headers: { host: 'localhost' },
        ...(method === 'GET' || method === 'DELETE' ? {} : { body: '{}' }),
      })
    const id = ctx('page-a', 'rev')
    const checks: [string, string, string, unknown][] = [
      ['workflow', 'GET', '/api/pages/page-a/workflow', id],
      ['status', 'PUT', '/api/pages/page-a/status', id],
      ['reviews', 'POST', '/api/pages/page-a/reviews', id],
      ['review', 'POST', '/api/pages/page-a/reviews/rev', id],
      ['review', 'DELETE', '/api/pages/page-a/reviews/rev', id],
      ['renew', 'POST', '/api/pages/page-a/renew', id],
      ['freshness', 'PUT', '/api/pages/page-a/freshness', id],
      ['verify', 'POST', '/api/pages/page-a/verify', id],
      ['verify', 'DELETE', '/api/pages/page-a/verify', id],
      ['statuses', 'GET', '/api/pages/statuses', undefined],
      ['statuses', 'PUT', '/api/pages/statuses', undefined],
      ['mine', 'GET', '/api/pages/reviews', undefined],
      ['outdated', 'GET', '/api/pages/outdated', undefined],
    ]
    for (const [h, method, path, c] of checks) {
      const res = await M[h]![method]!(bare(`${path}${q}`, method), c)
      expect(res.status, `${method} ${path}`).toBe(401)
    }
  })

  it('answers the default statuses and a 404 for an unknown page', async () => {
    const list = await call('statuses', 'GET', `/api/pages/statuses${q}`)
    const body = (await list.json()) as { statuses: { key: string }[]; counts: object }
    expect(body.statuses.map((s) => s.key)).toContain('approved')
    const missing = await call(
      'workflow',
      'GET',
      `/api/pages/nope/workflow${q}`,
      undefined,
      ctx('nope'),
    )
    expect(missing.status).toBe(404)
  })

  it('sets a status and refuses an unknown key with a code', async () => {
    const ok = await call(
      'status',
      'PUT',
      `/api/pages/page-a/status${q}`,
      { status: 'draft' },
      ctx('page-a'),
    )
    expect(ok.status).toBe(200)
    const bad = await call(
      'status',
      'PUT',
      `/api/pages/page-a/status${q}`,
      { status: 'nope' },
      ctx('page-a'),
    )
    expect(bad.status).toBe(400)
    expect(((await bad.json()) as { code: string }).code).toBe('unknown-status')
  })

  it('runs a review from request to approval with the principal as reviewer', async () => {
    const empty = await call(
      'reviews',
      'POST',
      `/api/pages/page-b/reviews${q}`,
      { reviewers: [] },
      ctx('page-b'),
    )
    expect(empty.status).toBe(400)
    const made = await call(
      'reviews',
      'POST',
      `/api/pages/page-b/reviews${q}`,
      { reviewers: [owner.actorId], dueDate: '2026-12-20' },
      ctx('page-b'),
    )
    expect(made.status).toBe(201)
    const { review } = (await made.json()) as { review: { id: string } }
    const again = await call(
      'reviews',
      'POST',
      `/api/pages/page-b/reviews${q}`,
      { reviewers: ['x'] },
      ctx('page-b'),
    )
    expect(again.status).toBe(409)
    const flow = (await (
      await call('workflow', 'GET', `/api/pages/page-b/workflow${q}`, undefined, ctx('page-b'))
    ).json()) as {
      status: { key: string }
      iAmReviewer: boolean
    }
    expect(flow.status.key).toBe('in-review')
    expect(flow.iAmReviewer).toBe(true)
    const manual = await call(
      'status',
      'PUT',
      `/api/pages/page-b/status${q}`,
      { status: 'approved' },
      ctx('page-b'),
    )
    expect(manual.status).toBe(409)
    const vote = await call(
      'review',
      'POST',
      `/api/pages/page-b/reviews/${review.id}${q}`,
      { action: 'approve', comment: 'Looks right' },
      ctx('page-b', review.id),
    )
    expect(vote.status).toBe(200)
    const done = (await (
      await call('workflow', 'GET', `/api/pages/page-b/workflow${q}`, undefined, ctx('page-b'))
    ).json()) as {
      status: { key: string }
    }
    expect(done.status.key).toBe('approved')
    const late = await call(
      'review',
      'POST',
      `/api/pages/page-b/reviews/${review.id}${q}`,
      { action: 'changes' },
      ctx('page-b', review.id),
    )
    expect(late.status).toBe(409)
  })

  it('sets an interval, renews, verifies and lists my reviews', async () => {
    const bad = await call(
      'freshness',
      'PUT',
      `/api/pages/page-a/freshness${q}`,
      { intervalDays: 45 },
      ctx('page-a'),
    )
    expect(bad.status).toBe(400)
    const set = await call(
      'freshness',
      'PUT',
      `/api/pages/page-a/freshness${q}`,
      { intervalDays: 90 },
      ctx('page-a'),
    )
    expect(set.status).toBe(200)
    expect(
      (await call('renew', 'POST', `/api/pages/page-a/renew${q}`, undefined, ctx('page-a'))).status,
    ).toBe(200)
    const verified = await call(
      'verify',
      'POST',
      `/api/pages/page-a/verify${q}`,
      { days: 30 },
      ctx('page-a'),
    )
    expect(verified.status).toBe(200)
    const flow = (await (
      await call('workflow', 'GET', `/api/pages/page-a/workflow${q}`, undefined, ctx('page-a'))
    ).json()) as {
      verified: { state: string }
    }
    expect(flow.verified.state).toBe('verified')
    expect(
      (await call('verify', 'DELETE', `/api/pages/page-a/verify${q}`, undefined, ctx('page-a')))
        .status,
    ).toBe(200)
    expect(
      (await call('verify', 'DELETE', `/api/pages/page-a/verify${q}`, undefined, ctx('page-a')))
        .status,
    ).toBe(404)
    expect((await call('mine', 'GET', `/api/pages/reviews${q}`)).status).toBe(200)
    expect((await call('outdated', 'GET', `/api/pages/outdated${q}`)).status).toBe(200)
  })
})
