/** The scenes routes ask for a read or an edit capability, so a key is bounded by its scopes. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { apiKeysRepo, createWorkspace } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-scenes-cap-')), 'db.sqlite')

let owner: TestOwner
let SCENES: typeof import('@/server/handlers/scenes/route')
let ORDER: typeof import('@/server/handlers/scenes/order/route')
let SLOTS: typeof import('@/server/handlers/scenes/slots/route')
let examKey = ''
let readKey = ''

const req = (path: string, method: string, headers: Record<string, string> = {}) =>
  new Request(`http://localhost:3000${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    ...(method === 'GET' || method === 'DELETE' ? {} : { body: '{}' }),
  })

beforeAll(async () => {
  owner = await makeTestOwner()
  SCENES = await import('@/server/handlers/scenes/route')
  ORDER = await import('@/server/handlers/scenes/order/route')
  SLOTS = await import('@/server/handlers/scenes/slots/route')
  const ws = createWorkspace({
    name: 'Scenes',
    slug: 'scenes-cap',
    creatorId: 'u-scenes',
    creatorEmail: 'o@scenes.test',
    creatorLanguage: 'en',
  }).workspaceId as string
  const mint = (scopes: string[]) =>
    apiKeysRepo.createApiKey({ workspaceId: ws, principalId: owner.actorId, label: scopes[0]!, scopes })
      .value
  examKey = mint(['exam:write'])
  readKey = mint(['page:read'])
})

describe('scenes reads', () => {
  it('refuse no credentials and a key whose scopes carry no read capability', async () => {
    expect((await SCENES.GET(req('/api/scenes', 'GET'))).status).toBe(401)
    expect((await SCENES.GET(req('/api/scenes', 'GET', owner.bearer(examKey)))).status).toBe(403)
    expect((await ORDER.GET(req('/api/scenes/order', 'GET', owner.bearer(examKey)))).status).toBe(403)
    expect((await SLOTS.GET(req('/api/scenes/slots', 'GET', owner.bearer(examKey)))).status).toBe(403)
  })

  it('still answer a read key and the owner session', async () => {
    expect((await SCENES.GET(req('/api/scenes', 'GET', owner.bearer(readKey)))).status).toBe(200)
    expect((await SCENES.GET(owner.request('/api/scenes'))).status).toBe(200)
  })
})

describe('scenes writes', () => {
  it('refuse a key that can read but not edit', async () => {
    const h = owner.bearer(readKey)
    const code = async (res: Response) => ((await res.json()) as { code?: string }).code
    const del = await SCENES.DELETE(req('/api/scenes', 'DELETE', h))
    expect(del.status).toBe(403)
    expect(await code(del)).toBe('capability_missing')
    expect((await ORDER.PUT(req('/api/scenes/order', 'PUT', h))).status).toBe(403)
    expect((await SLOTS.PUT(req('/api/scenes/slots', 'PUT', h))).status).toBe(403)
    expect((await SLOTS.PATCH(req('/api/scenes/slots', 'PATCH', h))).status).toBe(403)
  })
})
