/**
 * Widget preset repository guarantees (spec 06.06 DSG-506, migration 295): upserts by id, an ordered
 * live list, archive instead of delete, and the caps that keep the list a list.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  archivePreset,
  getPreset,
  initDb,
  listPresets,
  MAX_PRESETS,
  MAX_PRESET_CONFIG_BYTES,
  PresetConflictError,
  PresetValidationError,
  savePreset,
  widgetPresets,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-presets-')), 'test.db') })
})
beforeEach(() => {
  db.delete(widgetPresets).run()
})

describe('saving presets', () => {
  it('creates a preset and reads it back with its config', () => {
    savePreset(
      {
        presetId: 'due-bio',
        name: 'Due cards, Biology',
        widget: 'due-cards',
        config: { binding: { kind: 'database', id: 'db-decks' }, limit: 10 },
      },
      db,
    )
    expect(getPreset('due-bio', db)).toMatchObject({
      presetId: 'due-bio',
      name: 'Due cards, Biology',
      widget: 'due-cards',
      config: { binding: { kind: 'database', id: 'db-decks' }, limit: 10 },
      archivedAt: null,
    })
  })

  it('updates the same preset in place instead of adding a second row', () => {
    savePreset({ presetId: 'p', name: 'One', widget: 'streak' }, db)
    const first = getPreset('p', db)!
    savePreset({ presetId: 'p', name: 'Two', widget: 'streak', position: 3 }, db)
    const second = getPreset('p', db)!
    expect(listPresets(db)).toHaveLength(1)
    expect(second.name).toBe('Two')
    expect(second.position).toBe(3)
    expect(second.createdAt).toBe(first.createdAt)
  })

  it('refuses a preset with no name, no widget or an oversized config', () => {
    expect(() => savePreset({ presetId: 'a', name: ' ', widget: 'streak' }, db)).toThrow(
      PresetValidationError,
    )
    expect(() => savePreset({ presetId: 'b', name: 'B', widget: '' }, db)).toThrow(
      PresetValidationError,
    )
    const huge = { blob: 'x'.repeat(MAX_PRESET_CONFIG_BYTES + 1) }
    expect(() =>
      savePreset({ presetId: 'c', name: 'C', widget: 'note', config: huge }, db),
    ).toThrow(/too large/)
  })
})

describe('listing and archiving', () => {
  it('lists live presets in saved order', () => {
    savePreset({ presetId: 'b', name: 'B', widget: 'streak', position: 2 }, db)
    savePreset({ presetId: 'a', name: 'A', widget: 'quote', position: 1 }, db)
    expect(listPresets(db).map((preset) => preset.presetId)).toEqual(['a', 'b'])
  })

  it('archives instead of deleting, so the row survives a merge', () => {
    savePreset({ presetId: 'p', name: 'P', widget: 'streak' }, db)
    archivePreset('p', db)
    expect(listPresets(db)).toEqual([])
    expect(getPreset('p', db)?.archivedAt).toBeTruthy()
    archivePreset('p', db) // idempotent
  })

  it('reports an unknown preset as a conflict, not a silent success', () => {
    expect(() => archivePreset('missing', db)).toThrow(PresetConflictError)
  })

  it('refuses past the preset cap', () => {
    for (let i = 0; i < MAX_PRESETS; i++) {
      savePreset({ presetId: `p-${i}`, name: `P ${i}`, widget: 'streak' }, db)
    }
    expect(() => savePreset({ presetId: 'one-too-many', name: 'X', widget: 'streak' }, db)).toThrow(
      /at most/,
    )
  })
})
