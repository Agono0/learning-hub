/**
 * Hiding a scene through the API (spec 08 AMB-14100, AMB-14102, AMB-14103).
 *
 * The route is the only way a hide reaches storage, so this suite exercises the
 * real `requirePrincipal`: no principal is refused, an owner can hide and show a
 * scene, a scene that is not there is 404 rather than a silent write, and a body
 * that is not a boolean is 400. It also pins the one field the list reads, so the
 * list and its count cannot drift apart.
 */
import { BUILTIN_SCENES } from '@learning-hub/core/ambient/builtin-scenes'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-scenes-hidden-')), 'scenes.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  scenes: typeof import('../src/server/handlers/scenes/route')
  scene: typeof import('../src/server/handlers/scenes/[id]/route')
  db: typeof import('@learning-hub/db')
}

let M: Modules
let owner: TestOwner

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const url = (id: string) => `http://localhost:3000/api/scenes/${id}`

beforeAll(async () => {
  const [scenes, scene, db] = await Promise.all([
    import('../src/server/handlers/scenes/route'),
    import('../src/server/handlers/scenes/[id]/route'),
    import('@learning-hub/db'),
  ])
  owner = await makeTestOwner()
  M = { scenes, scene, db }

  // Migration 355 is registered; running it again is idempotent and keeps this
  // suite independent of how the test database was initialised.
  const runner = await import('../../../packages/db/src/migrations/runner')
  const migration = await import('../../../packages/db/src/migrations/355-scene-prefs')
  migration.scenePrefsMigration.up(runner.createMigrationContext(M.db.getRawDb()))

  const now = new Date().toISOString()
  M.db.db
    .insert(M.db.scenes)
    .values({
      id: 'scene_rain',
      name: 'Rain',
      document: BUILTIN_SCENES[0],
      builtIn: false,
      createdAt: now,
      updatedAt: now,
    })
    .run()
})

async function hiddenIds(): Promise<string[]> {
  // The list route reads the principal too, so it is called the way the app calls it.
  const res = await M.scenes.GET(owner.request('http://localhost:3000/api/scenes'))
  const body = (await res.json()) as { hidden: string[] }
  return body.hidden
}

describe('PATCH /api/scenes/:id', () => {
  it('refuses a request with no principal and writes nothing', async () => {
    const res = await M.scene.PATCH(
      new Request(url('scene_rain'), {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ hidden: true }),
      }),
      ctx('scene_rain'),
    )
    expect(res.status).toBe(401)
    expect(await hiddenIds()).toEqual([])
  })

  it('hides a scene for the owner and shows it in the list field', async () => {
    const res = await M.scene.PATCH(
      owner.request(url('scene_rain'), { method: 'PATCH', json: { hidden: true } }),
      ctx('scene_rain'),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, id: 'scene_rain', hidden: true })
    expect(await hiddenIds()).toContain('scene_rain')
  })

  it('brings the scene back and drops it from the list field', async () => {
    const res = await M.scene.PATCH(
      owner.request(url('scene_rain'), { method: 'PATCH', json: { hidden: false } }),
      ctx('scene_rain'),
    )
    expect(res.status).toBe(200)
    expect(await hiddenIds()).not.toContain('scene_rain')
  })

  it('answers 404 for a scene that is not there', async () => {
    const res = await M.scene.PATCH(
      owner.request(url('scene_missing'), { method: 'PATCH', json: { hidden: true } }),
      ctx('scene_missing'),
    )
    expect(res.status).toBe(404)
  })

  it('answers 400 for a body that is not a boolean', async () => {
    const res = await M.scene.PATCH(
      owner.request(url('scene_rain'), { method: 'PATCH', json: { hidden: 'yes' } }),
      ctx('scene_rain'),
    )
    expect(res.status).toBe(400)
  })
})
