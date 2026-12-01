/** SPR-201: all five archetypes can be previewed through GET, and a made-up one is rejected. */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-p3d-')), 's.db')

let route: typeof import('../src/server/handlers/spatial/palace-3d/route')
let palaceId = 0

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  palaceId = db.createPalace({ name: 'Home' }).palace.id
  route = await import('../src/server/handlers/spatial/palace-3d/route')
})

const get = (qs: string) => route.GET(Req(`http://localhost/api/spatial/palace-3d?${qs}`))

describe('/api/spatial/palace-3d archetype preview', () => {
  it.each([
    'roman_villa',
    'modern_gallery',
    'cyber_sanctum',
    'renaissance_library',
    'zen_monastery',
  ])('previews %s without saving', async (a) => {
    const res = await get(`palaceId=${palaceId}&archetype=${a}`)
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({
      persisted: false,
      scene: { environmentArchetype: a },
    })
  })
  it('rejects an unknown archetype', async () => {
    expect((await get(`palaceId=${palaceId}&archetype=igloo`)).status).toBe(400)
  })
})
