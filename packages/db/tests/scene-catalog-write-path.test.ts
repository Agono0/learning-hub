/**
 * The two rules the scene catalog's write path owns, against an isolated temp database:
 *
 * - AMB-6600 rule 5: a newly installed scene goes to the end of the installed group. The column
 *   defaults to 0, so a save that never set it put every install at the front of the picker.
 * - AMB-4900 rules 2, 3 and 4: the cap refuses an install and names the cap and the count, an edit
 *   at the cap still saves, and removing a scene frees its slot immediately.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { SCENE_LIMITS } from '@learning-hub/core/ambient/scene-catalog'
import { createDefaultScene } from '@learning-hub/core/ambient/scene'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-scene-write-')), 'db.db')

let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  db = await import('@learning-hub/db')
  await db.initDb({ path: process.env.LEARNING_HUB_DB })
})

describe('scene catalog write path', () => {
  it('puts a new install at the end of the list rather than at the front (AMB-6600 rule 5)', () => {
    const workspace = 'ws-order'
    expect(db.saveScene(createDefaultScene('order-first', 'First'), { workspaceId: workspace }).ok).toBe(
      true,
    )
    expect(
      db.saveScene(createDefaultScene('order-second', 'Second'), { workspaceId: workspace }).ok,
    ).toBe(true)

    const ids = db.listScenes(workspace).map((row) => row.id)
    expect(ids.indexOf('order-first')).toBeLessThan(ids.indexOf('order-second'))

    const first = db.getScene('order-first', workspace)
    const second = db.getScene('order-second', workspace)
    expect(first?.sortOrder).toBeGreaterThan(0)
    expect(second?.sortOrder).toBeGreaterThan(first?.sortOrder ?? 0)
  })

  it('refuses the install past the cap, saves an edit at the cap, and frees a slot on delete', () => {
    const workspace = 'ws-cap'
    // Fill to the cap whatever the workspace already holds, so the test does not depend on how many
    // built-ins this database seeded.
    let installed = db.listScenes(workspace).length
    for (let index = installed; index < SCENE_LIMITS.maxScenes; index++) {
      const filled = db.saveScene(createDefaultScene(`fill-${index}`, `Fill ${index}`), {
        workspaceId: workspace,
      })
      expect(filled.ok).toBe(true)
    }
    installed = db.listScenes(workspace).length
    expect(installed).toBe(SCENE_LIMITS.maxScenes)

    // The 61st is refused, and the refusal names the cap and the count (rule 2).
    const refused = db.saveScene(createDefaultScene('one-too-many', 'One too many'), {
      workspaceId: workspace,
    })
    expect(refused.ok).toBe(false)
    if (refused.ok) return
    const message = refused.errors.join(' ')
    expect(message).toContain('scene-limit')
    expect(message).toContain(String(SCENE_LIMITS.maxScenes))
    expect(message).toContain(String(installed))

    // An edit at the cap is not an install: the scene is already in the list and keeps its slot.
    const existing = db.getScene('fill-0', workspace)
    expect(existing).not.toBeNull()
    if (!existing) return
    const edited = db.saveScene(
      { ...existing.document, name: 'Renamed at the cap' },
      { workspaceId: workspace },
    )
    expect(edited.ok).toBe(true)
    expect(db.getScene('fill-0', workspace)?.name).toBe('Renamed at the cap')

    // Removing a scene frees its slot immediately (rule 3), so the next install is accepted.
    expect(db.deleteScene('fill-0', workspace)).toBe(true)
    expect(db.listScenes(workspace).length).toBe(SCENE_LIMITS.maxScenes - 1)
    const afterDelete = db.saveScene(createDefaultScene('freed-slot', 'Freed slot'), {
      workspaceId: workspace,
    })
    expect(afterDelete.ok).toBe(true)
  })
})
