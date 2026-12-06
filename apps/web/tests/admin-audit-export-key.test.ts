/**
 * A key's scopes bound the audit export, not its owner's seat (#4941).
 *
 * The export asks for `audit.read` by resolving the caller's member row and handing it to
 * `exportWorkspaceAudit`, which answers from that row's ROLE. A key minted by the owner resolves to
 * the owner's member row, so the role check passed for any key the owner ever minted and a
 * `page:read` key exported the whole workspace log.
 *
 * Every request here is real: a real key row minted in the temp database, resolved by the real
 * `resolvePrincipal`, through the real handler. The workspace is a TENANT (`create-tenant`), the one
 * shape that writes the owner's member row - in a page workspace there are no member rows at all,
 * so every member-row route answers the owner 403 and a test written against it proves nothing.
 *
 * The same request is made by the owner's own session and must still answer 200, so the refusal is
 * the key's scopes and not a broken route.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-audit-export-')), 'e.db')

type Handler = { GET?: (req: Request, ctx?: unknown) => Promise<Response> }

let owner: TestOwner
let pageKey = ''
let workspaceId = ''

/** A request carrying a real minted key, the way an agent calls the API. */
const asKey = (key: string, path: string) =>
  new Request(`http://localhost:3000${path}`, {
    method: 'GET',
    headers: {
      host: 'localhost:3000',
      authorization: `Bearer ${key}`,
      'sec-fetch-site': 'same-origin',
    },
  })

const code = async (res: Response) => ((await res.clone().json()) as { code?: string }).code

beforeAll(async () => {
  owner = await makeTestOwner()
  const db = await import('@learning-hub/db')
  const workspaces = (await import('@/server/handlers/workspaces/route')) as Handler & {
    POST?: (req: Request) => Promise<Response>
  }
  const created = (await (
    await workspaces.POST!(
      owner.request('/api/workspaces', {
        method: 'POST',
        json: {
          action: 'create-tenant',
          name: 'Audit export key',
          slug: 'audit-export-key',
          creatorId: owner.actorId,
          creatorEmail: 'owner@example.com',
          creatorLanguage: 'en',
        },
      }),
    )
  ).json()) as { workspaceId: string }
  workspaceId = created.workspaceId
  pageKey = db.apiKeysRepo.createApiKey({
    workspaceId,
    principalId: owner.actorId,
    label: 'page reader',
    scopes: ['page:read'],
  }).value
})

describe('GET /api/admin/audit/export', () => {
  it('refuses a page:read key the whole log', async () => {
    const { GET } = (await import('@/server/handlers/admin/audit/export/route')) as Handler
    const res = await GET!(
      asKey(pageKey, `/api/admin/audit/export?workspaceId=${workspaceId}&format=json`),
    )
    expect(res.status).toBe(403)
    expect(await code(res)).toBe('capability_missing')
  })

  it('still exports for the owner session', async () => {
    const { GET } = (await import('@/server/handlers/admin/audit/export/route')) as Handler
    const res = await GET!(
      owner.request(`/api/admin/audit/export?workspaceId=${workspaceId}&format=json`),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('x-audit-rows')).not.toBeNull()
  })
})
