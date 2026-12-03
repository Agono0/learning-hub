import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-idsess-')), 'db.sqlite')

const ROUTES = [
  ['/api/automation-messages', () => import('@/server/handlers/automation-messages/route')],
  ['/api/automation-notices', () => import('@/server/handlers/automation-notices/route')],
] as const

describe('identity comes from the session, not the request', () => {
  let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
  beforeAll(async () => {
    const { makeTestOwner } = await import('./helpers/principal')
    owner = await makeTestOwner()
  })
  for (const [path, load] of ROUTES) {
    it(`${path} GET without a session is 401, even with ownerId`, async () => {
      const { GET } = await load()
      const res = await GET(new Request(`http://localhost${path}?ownerId=owner`))
      expect(res.status).toBe(401)
    })
    it(`${path} POST without a session is 401`, async () => {
      const { POST } = await load()
      const res = await POST(
        new Request(`http://localhost${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', origin: 'http://localhost' },
          body: JSON.stringify({ id: 'x', ownerId: 'owner' }),
        }),
      )
      expect(res.status).toBe(401)
    })
    it(`${path} with a session ignores nobody's ownerId: another id is 403, none is 200`, async () => {
      const { GET } = await load()
      const bad = await GET(owner.request(`${path}?ownerId=someone-else`))
      expect(bad.status).toBe(403)
      const ok = await GET(owner.request(path))
      expect(ok.status).toBe(200)
    })
    it(`${path} POST with a session still validates the body (400)`, async () => {
      const { POST } = await load()
      const res = await POST(owner.request(path, { method: 'POST', json: {} }))
      expect(res.status).toBe(400)
    })
  }
})
