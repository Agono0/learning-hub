/**
 * Saving over a built-in scene through the API (AMB-020.5).
 *
 * A built-in ships with the app, so a save may neither replace it nor revive
 * it. The refusal has to hold before the row is seeded as well: the seeding
 * pass skips an id that already has a row, so a save that landed first would
 * leave a look-alike row the shipped scene can never replace.
 */
import { BUILTIN_SCENES } from '@learning-hub/core'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-scenes-builtin-')), 'scenes.db')

let SCENES: typeof import('@/server/handlers/scenes/route')
let db: typeof import('@learning-hub/db')
let owner: TestOwner

beforeAll(async () => {
  owner = await makeTestOwner()
  SCENES = await import('@/server/handlers/scenes/route')
  db = await import('@learning-hub/db')
})

describe('POST /api/scenes', () => {
  it('refuses a built-in id with a new document, and the shipped document is what gets stored', async () => {
    const builtin = BUILTIN_SCENES[0]!
    const res = await SCENES.POST(
      owner.request('http://localhost:3000/api/scenes', {
        method: 'POST',
        json: { ...builtin, name: 'Look-alike' },
      }),
    )
    expect(res.status).toBe(422)
    // The stored document is what carries the proof, not the refusal status: this
    // holds whether or not the id was seeded before the save, and a save that had
    // been accepted would leave the posted document in that row, which the seeding
    // pass then skips.
    db.ensureBuiltinScenes('local')
    expect(db.getScene(builtin.id)?.document.name).toBe(builtin.name)
  })
})
