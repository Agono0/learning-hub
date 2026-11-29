/**
 * Design repository guarantees (bundle 4, token and theme half):
 *
 *  - only legal documents are written; invalid JSON, an unknown token and a
 *    too-large document are refused with reasons instead of stored
 *  - a built-in id is never editable, and a taken id is a conflict
 *  - archiving hides a row without losing its identity, and a re-import restores it
 *  - exactly one design can be active, and activating a built-in clears the slot
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { BUILTIN_DESIGNS, duplicateDesignSystem } from '@learning-hub/core/design-systems'
import {
  DesignConflictError,
  DesignValidationError,
  archiveDesign,
  coerceDocument,
  createDesign,
  designs,
  designIds,
  getActiveDesign,
  getDesign,
  initDb,
  listDesigns,
  restoreDesign,
  setActiveDesign,
  updateDesign,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

/** A valid document to mutate: the first shipped palette under a fresh id. */
function doc(id = 'my-theme', name = 'My theme') {
  return duplicateDesignSystem(BUILTIN_DESIGNS[0], id, name)
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-designs-')), 'designs.db') })
})
beforeEach(() => {
  db.delete(designs).run()
})

describe('coerceDocument', () => {
  it('accepts a document object and a JSON string', () => {
    expect(coerceDocument(doc()).id).toBe('my-theme')
    expect(coerceDocument(JSON.stringify(doc())).name).toBe('My theme')
  })

  it('refuses broken JSON, a bad version and an unknown override token', () => {
    expect(() => coerceDocument('{nope')).toThrow(DesignValidationError)
    expect(() => coerceDocument({ v: 99 })).toThrow(/newer/)
    const bad = doc() as unknown as { overrides: Record<string, Record<string, string>> }
    bad.overrides = { light: { '--not-a-token': '1px' } }
    expect(() => coerceDocument(bad)).toThrow(DesignValidationError)
  })

  it('refuses a document over the byte cap', () => {
    const huge = { ...doc(), description: 'x'.repeat(33 * 1024) }
    expect(() => coerceDocument(JSON.stringify(huge))).toThrow(/larger/)
  })
})

describe('create and update', () => {
  it('creates, lists and reads back the same document', () => {
    const { summary, restored } = createDesign({ doc: doc() }, db)
    expect(restored).toBe(false)
    expect(summary.id).toBe('my-theme')
    expect(listDesigns({}, db).map((d) => d.id)).toEqual(['my-theme'])
    expect(getDesign('my-theme', db)?.name).toBe('My theme')
  })

  it('refuses a taken id and a built-in id', () => {
    createDesign({ doc: doc() }, db)
    expect(() => createDesign({ doc: doc() }, db)).toThrow(DesignConflictError)
    expect(() => createDesign({ doc: doc(BUILTIN_DESIGNS[0].id) }, db)).toThrow(/built-in/)
  })

  it('updates in place and refuses an id change', () => {
    createDesign({ doc: doc() }, db)
    const next = doc('my-theme', 'Renamed')
    updateDesign('my-theme', { doc: next }, db)
    expect(getDesign('my-theme', db)?.name).toBe('Renamed')
    expect(() => updateDesign('my-theme', { doc: doc('other-id') }, db)).toThrow(/cannot change/)
  })
})

describe('archive and restore', () => {
  it('hides an archived design and restores it under the same id', () => {
    createDesign({ doc: doc() }, db)
    expect(archiveDesign('my-theme', db)).toBe(true)
    expect(listDesigns({}, db)).toEqual([])
    expect(listDesigns({ includeArchived: true }, db)).toHaveLength(1)
    expect(getDesign('my-theme', db)).not.toBeNull()
    expect(restoreDesign('my-theme', db)).toBe(true)
    expect(listDesigns({}, db)).toHaveLength(1)
  })

  it('re-importing an archived id restores it instead of failing', () => {
    createDesign({ doc: doc() }, db)
    archiveDesign('my-theme', db)
    const again = createDesign({ doc: doc('my-theme', 'Back again') }, db)
    expect(again.restored).toBe(true)
    expect(getDesign('my-theme', db)?.name).toBe('Back again')
    expect(designIds(db)).toEqual(['my-theme'])
  })
})

describe('active design', () => {
  it('keeps exactly one active design', () => {
    createDesign({ doc: doc('one', 'One'), activate: true }, db)
    createDesign({ doc: doc('two', 'Two'), activate: true }, db)
    expect(getActiveDesign(db)?.id).toBe('two')
    expect(
      listDesigns({}, db)
        .filter((d) => d.isActive)
        .map((d) => d.id),
    ).toEqual(['two'])
  })

  it('clears the slot when a built-in is activated, and refuses an archived one', () => {
    createDesign({ doc: doc(), activate: true }, db)
    expect(setActiveDesign(BUILTIN_DESIGNS[0].id, db)).toBeNull()
    expect(getActiveDesign(db)).toBeNull()
    archiveDesign('my-theme', db)
    expect(() => setActiveDesign('my-theme', db)).toThrow(/archived/)
  })
})
