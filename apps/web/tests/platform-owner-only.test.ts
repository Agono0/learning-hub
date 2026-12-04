/**
 * The platform-level surfaces are owner-only (unit C6).
 *
 * `/api/platform/deliveries`, `/api/platform/digest` (GET and POST) and
 * `/api/platform/server-surface` describe or act on the whole process: the webhook ledger with its
 * subscriber ids and verdicts, the digest run that sends webhooks and push, and the server's bind
 * configuration, guard ladder and route manifest. None of them has a workspace dimension, so
 * membership is the wrong gate - a member session in any workspace would read the whole install's
 * delivery history or trigger a send. They take a bare `requirePrincipal`, the same way
 * `/api/platform/runtime` does.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-platform-owner-only-')),
  'db.sqlite',
)

const MEMBER = 'actor-platform-1'

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  deliveries: typeof import('@/server/handlers/platform/deliveries/route')
  digest: typeof import('@/server/handlers/platform/digest/route')
  surface: typeof import('@/server/handlers/platform/server-surface/route')
}

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    deliveries: await import('@/server/handlers/platform/deliveries/route'),
    digest: await import('@/server/handlers/platform/digest/route'),
    surface: await import('@/server/handlers/platform/server-surface/route'),
  }
})

const ownerReq = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const memberReq = (token: string, path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      cookie: `lh_session=${encodeURIComponent(token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

describe('the platform surfaces refuse a member session', () => {
  it('refuses all four methods with 403 not_owner, not a 400 from a missing parameter', async () => {
    const created = await H.workspaces.POST(
      ownerReq('workspaces', 'POST', { action: 'create', name: 'Platform' }),
    )
    const { workspace } = (await created.json()) as { workspace: { id: string } }
    addPageWorkspaceMember({ workspaceId: workspace.id, principalId: MEMBER, role: 'editor' })
    const token = issueMemberSession({ workspaceId: workspace.id, principalId: MEMBER }).token

    const calls: Array<[string, () => Promise<Response>]> = [
      [
        'GET /api/platform/deliveries',
        () => H.deliveries.GET(memberReq(token, 'platform/deliveries')),
      ],
      ['GET /api/platform/digest', () => H.digest.GET(memberReq(token, 'platform/digest'))],
      [
        'POST /api/platform/digest',
        () => H.digest.POST(memberReq(token, 'platform/digest', 'POST', { retryOnly: false })),
      ],
      [
        'GET /api/platform/server-surface',
        () => H.surface.GET(memberReq(token, 'platform/server-surface')),
      ],
    ]

    for (const [label, call] of calls) {
      const res = await call()
      expect(res.status, label).toBe(403)
      expect(JSON.stringify(await res.json()), label).toContain('not_owner')
    }
  })

  it('still answers the owner', async () => {
    const deliveries = await H.deliveries.GET(ownerReq('platform/deliveries'))
    expect(deliveries.status).toBe(200)
    const ledger = (await deliveries.json()) as { ok: boolean; records: unknown[] }
    expect(ledger.ok).toBe(true)
    expect(Array.isArray(ledger.records)).toBe(true)

    const surface = await H.surface.GET(ownerReq('platform/server-surface'))
    expect(surface.status).toBe(200)

    const digest = await H.digest.GET(ownerReq('platform/digest'))
    expect(digest.status).toBe(200)
  })
})
