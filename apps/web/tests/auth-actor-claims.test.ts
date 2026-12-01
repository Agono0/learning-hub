import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-claims-')), 'db.sqlite')

// Body or query identity is a claim: it must equal the session's actor (403), and no session is 401.
const CASES = [
  [
    'POST',
    '/api/auth/sessions',
    () => import('@/server/handlers/auth/sessions/route'),
    { kind: 'browser', deviceLabel: 'x', region: 'Cairo' },
  ],
  [
    'POST',
    '/api/auth/sessions/revoke',
    () => import('@/server/handlers/auth/sessions/revoke/route'),
    { sessionId: 's' },
  ],
  [
    'POST',
    '/api/auth/sessions/revoke-others',
    () => import('@/server/handlers/auth/sessions/revoke-others/route'),
    { keepSessionId: 's' },
  ],
  [
    'POST',
    '/api/auth/sessions/persistent',
    () => import('@/server/handlers/auth/sessions/persistent/route'),
    { sessionId: 's', persistent: true },
  ],
  [
    'POST',
    '/api/api-keys',
    () => import('@/server/handlers/api-keys/route'),
    { workspaceId: 'w', label: 'k', scopes: [] },
  ],
  [
    'POST',
    '/api/automations',
    () => import('@/server/handlers/automations/route'),
    { workspaceId: 'w', rule: {} },
  ],
  [
    'POST',
    '/api/forms',
    () => import('@/server/handlers/forms/route'),
    { databaseId: 'd', workspaceId: 'w', title: 't' },
  ],
] as const

describe('the acting identity is the session', () => {
  let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
  beforeAll(async () => {
    const { makeTestOwner } = await import('./helpers/principal')
    owner = await makeTestOwner()
  })
  for (const [method, path, load, extra] of CASES) {
    const key = path.includes('/api/forms') ? 'ownerId' : 'actorId'
    it(`${path}: no session is 401, another actor is 403`, async () => {
      const h = (await load()) as Record<string, (r: Request) => Promise<Response>>
      const anon = await h[method]!(
        new Request(`http://localhost${path}`, {
          method,
          headers: { 'content-type': 'application/json', origin: 'http://localhost' },
          body: JSON.stringify({ ...extra, [key]: 'someone-else' }),
        }),
      )
      expect(anon.status).toBe(401)
      const forged = await h[method]!(
        owner.request(path, { method, json: { ...extra, [key]: 'someone-else' } }),
      )
      expect(forged.status).toBe(403)
    })
  }
})
