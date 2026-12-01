/**
 * Designer template pack repository guarantees (spec 06.05 DSG-400, migration 298): an install is
 * recorded once, an update skips edited items, and a removal takes back only what the pack owns.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  DETACHED_PACK_PREFIX,
  PackConflictError,
  applyPackUpdate,
  getPack,
  initDb,
  listPackItems,
  markItemEdited,
  recordInstall,
  removePack,
  templatePackItems,
  templatePacks,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-packs-')), 'test.db') })
})
beforeEach(() => {
  db.delete(templatePackItems).run()
  db.delete(templatePacks).run()
})

const items = [
  { itemId: 'today', localId: 'layout-1', kind: 'layout' },
  { itemId: 'course-page', localId: 'page-1', kind: 'page-template', direction: 'rtl' as const },
]

describe('install', () => {
  it('records the pack and every local id it created', () => {
    const pack = recordInstall({ packId: 'study-pack', version: 1, items }, db)
    expect(pack).toMatchObject({ packId: 'study-pack', version: 1 })
    const rows = listPackItems('study-pack', db)
    expect(rows.map((r) => r.localId)).toEqual(['layout-1', 'page-1'])
    expect(rows[1].direction).toBe('rtl')
    expect(rows.every((r) => r.editedSinceInstall === 0)).toBe(true)
  })

  it('refuses a second install of the same pack', () => {
    recordInstall({ packId: 'study-pack', version: 1, items }, db)
    expect(() => recordInstall({ packId: 'study-pack', version: 1, items }, db)).toThrow(
      PackConflictError,
    )
    expect(listPackItems('study-pack', db)).toHaveLength(2)
  })

  it('refuses a pack with no id or no version', () => {
    expect(() => recordInstall({ packId: '  ', version: 1, items }, db)).toThrow(PackConflictError)
    expect(() => recordInstall({ packId: 'x', version: 0, items }, db)).toThrow(PackConflictError)
  })
})

describe('update', () => {
  it('moves unedited items to the new version and skips edited ones', () => {
    recordInstall({ packId: 'study-pack', version: 1, items }, db)
    markItemEdited('study-pack', 'course-page', db)
    const result = applyPackUpdate(
      { packId: 'study-pack', version: 2, itemIds: ['today', 'course-page'] },
      db,
    )
    expect(result.updated).toEqual(['today'])
    expect(result.skipped).toEqual([{ itemId: 'course-page', reason: 'edited-since-install' }])
    expect(getPack('study-pack', db)?.version).toBe(2)
    const rows = listPackItems('study-pack', db)
    expect(rows.find((r) => r.itemId === 'today')?.installedVersion).toBe(2)
    expect(rows.find((r) => r.itemId === 'course-page')?.installedVersion).toBe(1)
  })

  it('refuses a version that is not newer, and an unknown pack', () => {
    recordInstall({ packId: 'study-pack', version: 2, items }, db)
    expect(() => applyPackUpdate({ packId: 'study-pack', version: 2, itemIds: [] }, db)).toThrow(
      PackConflictError,
    )
    expect(() => applyPackUpdate({ packId: 'nope', version: 3, itemIds: [] }, db)).toThrow(
      PackConflictError,
    )
  })

  it('refuses to mark an item that does not belong to the pack', () => {
    recordInstall({ packId: 'study-pack', version: 1, items }, db)
    expect(() => markItemEdited('study-pack', 'not-there', db)).toThrow(PackConflictError)
  })
})

describe('removal', () => {
  it('takes back owned items and detaches the ones the user edited', () => {
    recordInstall({ packId: 'study-pack', version: 1, items }, db)
    markItemEdited('study-pack', 'course-page', db)
    const result = removePack('study-pack', db)
    expect(result).toEqual({ removed: ['layout-1'], kept: ['page-1'] })
    expect(getPack('study-pack', db)).toBeNull()
    expect(listPackItems('study-pack', db)).toHaveLength(0)
    const all = db.select().from(templatePackItems).all()
    expect(all).toHaveLength(1)
    expect(all[0].packId).toBe(`${DETACHED_PACK_PREFIX}study-pack`)
    expect(all[0].localId).toBe('page-1')
  })

  it('allows installing again after a removal', () => {
    recordInstall({ packId: 'study-pack', version: 1, items }, db)
    removePack('study-pack', db)
    expect(() => recordInstall({ packId: 'study-pack', version: 1, items }, db)).not.toThrow()
  })

  it('refuses to remove a pack that is not installed', () => {
    expect(() => removePack('ghost', db)).toThrow(PackConflictError)
  })
})
