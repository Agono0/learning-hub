/**
 * The admin runtime read is session-only: a key is refused, whatever it was minted with (#4957).
 *
 * What `GET /api/admin/runtime` answers is how this install is built - the schema version, the
 * migrations it has recorded, the registry steps it has not run, and the seed guard's answer with
 * the override variable's name and value. There is no workspace to pin a key to, and no capability
 * that should bound it, so the route refuses every key rather than asking for one.
 *
 * Before the change the handler called `requirePrincipal(req)` and nothing else, which admits any
 * key of any scope: a key's actor is its owner, so the read answered a credential issued to read
 * pages. Every request here is real - a real key row, the real `resolvePrincipal`, the real handler.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-runtime-key-')), 'r.db')

type Handler = { GET?: (req: Request, ctx?: unknown) => Promise<Response> }

let owner: TestOwner
let pageKey = ''
let workspaceId = ''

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
          name: 'Runtime key',
          slug: 'runtime-key',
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

describe('GET /api/admin/runtime', () => {
  it('refuses a page:read key the install internals', async () => {
    const { GET } = (await import('@/server/handlers/admin/runtime/route')) as Handler
    const res = await GET!(asKey(pageKey, '/api/admin/runtime'))
    expect(res.status).toBe(403)
    expect(await code(res)).toBe('capability_missing')
  })

  it('still answers the owner session', async () => {
    const { GET } = (await import('@/server/handlers/admin/runtime/route')) as Handler
    const res = await GET!(owner.request('/api/admin/runtime'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { schema?: { version?: number } }
    expect(typeof body.schema?.version).toBe('number')
  })
})
