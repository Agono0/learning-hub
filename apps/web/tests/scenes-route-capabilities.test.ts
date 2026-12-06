/** The scenes routes ask for a read or an edit capability, so a key is bounded by its scopes. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { apiKeysRepo, createWorkspace } from '@learning-hub/db'
import { createDefaultScene } from '@learning-hub/core/ambient/scene'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-scenes-cap-')), 'db.sqlite')

let owner: TestOwner
let SCENES: typeof import('@/server/handlers/scenes/route')
let ORDER: typeof import('@/server/handlers/scenes/order/route')
let SLOTS: typeof import('@/server/handlers/scenes/slots/route')
let examKey = ''
let readKey = ''
let writeKey = ''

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
  writeKey = mint(['page:write'])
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

describe('the delete asks for a capability of its own', () => {
  it('admits an edit key on the save and refuses that same key on the delete', async () => {
    const h = owner.bearer(writeKey)
    const scene = createDefaultScene('scene-cap-1', 'Capability check')
    const saved = await SCENES.POST(
      new Request('http://localhost:3000/api/scenes', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...h },
        body: JSON.stringify(scene),
      }),
    )
    expect(saved.status).toBe(201)

    // `page:write` translates to content.create and content.edit, and to nothing delete-shaped:
    // SCOPE_CAPABILITIES has no entry that yields content.delete. Before #3130 this route asked
    // content.edit, so this key deleted the scene and the test could not tell the two apart.
    const del = await SCENES.DELETE(req('/api/scenes?id=scene-cap-1', 'DELETE', h))
    expect(del.status).toBe(403)
    expect(((await del.json()) as { code?: string }).code).toBe('capability_missing')

    // The owner's session holds content.delete, and the same request removes the scene.
    const byOwner = await SCENES.DELETE(
      owner.request('/api/scenes?id=scene-cap-1', { method: 'DELETE' }),
    )
    expect(byOwner.status).toBe(200)
  })
})
