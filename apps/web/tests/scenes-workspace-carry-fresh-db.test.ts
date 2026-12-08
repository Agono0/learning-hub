/**
 * The scenes surface on a fresh database, and the workspace carried into a delete.
 *
 * The first `GET /api/scenes` of a fresh database is what seeds the shipped scenes, so it is the
 * call that proves a row can be written at all. The delete then proves the workspace travels with
 * the id: a scene one workspace saved is not another workspace's to delete.
 */
import { BUILTIN_SCENES } from '@learning-hub/core'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { createVerifiedSession } from '@learning-hub/db'
import { makeTestOwner, ownerActorId, sessionOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-scenes-carry-')), 'scenes.db')

let H: typeof import('@/server/handlers/scenes/route')
let owner: TestOwner
let other: TestOwner

const api = (who: TestOwner, path: string, init: RequestInit & { json?: unknown } = {}) =>
  who.request(`http://localhost:3000${path}`, init)

beforeAll(async () => {
  owner = await makeTestOwner()
  H = await import('@/server/handlers/scenes/route')
  // The same owner, in a second session pinned to another workspace: the route is owner-only, so a
  // second workspace has to be reached by the person who may use it.
  other = sessionOwner(
    ownerActorId(),
    createVerifiedSession({
      actorId: ownerActorId(),
      kind: 'browser',
      deviceLabel: 'other workspace',
      workspaceId: 'ws_scene_other',
    }).token,
  )
})

it('serves the list, and seeds the shipped scenes, on a fresh database', async () => {
  const res = await H.GET(api(owner, '/api/scenes'))
  expect(res.status).toBe(200)
  const body = (await res.json()) as { scenes: { id: string; workspaceId: string }[] }
  expect(body.scenes.length).toBeGreaterThanOrEqual(BUILTIN_SCENES.length)
  expect(body.scenes.some((scene) => scene.id === BUILTIN_SCENES[0]!.id)).toBe(true)
})

it("deletes a scene the caller's workspace holds, and refuses another workspace's", async () => {
  const document = { ...BUILTIN_SCENES[0]!, id: 'scene_carry_test_0001', name: 'Carry test' }
  const saved = await H.POST(api(owner, '/api/scenes', { method: 'POST', json: document }))
  expect(saved.status).toBe(201)

  const theirs = await H.DELETE(api(other, `/api/scenes?id=${document.id}`, { method: 'DELETE' }))
  expect(theirs.status).toBe(409)

  const mine = await H.DELETE(api(owner, `/api/scenes?id=${document.id}`, { method: 'DELETE' }))
  expect(mine.status).toBe(200)
})
