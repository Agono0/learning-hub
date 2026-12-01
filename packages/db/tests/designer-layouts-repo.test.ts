/**
 * Designer layout repository guarantees (spec 06.01 DSG-001, DSG-007, DSG-008): only valid layouts are stored,
 * overlaps are resolved at every breakpoint before storing, a stale save is a conflict, removal archives, and a
 * re-created id restores the archived row.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { overlaps, type LayoutDoc } from '@learning-hub/core/layout-engine'
import {
  LayoutConflictError,
  LayoutValidationError,
  MAX_LAYOUTS,
  archiveLayout,
  createLayout,
  designerLayouts,
  duplicateLayout,
  getLayout,
  initDb,
  listLayouts,
  renameLayout,
  reorderLayouts,
  saveLayout,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const doc = (id = 'morning', over: Record<string, unknown> = {}) => ({
  v: 1,
  id,
  name: 'Morning',
  surface: 'dashboard',
  items: [
    { id: 'a', widget: 'timer', config: {}, pos: { lg: { x: 0, y: 0, w: 6, h: 4 } } },
    { id: 'b', widget: 'stats', config: {}, pos: { lg: { x: 0, y: 0, w: 6, h: 4 } } },
  ],
  ...over,
})

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-layout-')), 'test.db') })
})
beforeEach(() => {
  db.delete(designerLayouts).run()
})

describe('designer layouts', () => {
  it('stores a valid layout with overlaps already resolved at every breakpoint', () => {
    createLayout({ doc: doc() }, db)
    const got = getLayout('morning', db)!.doc as LayoutDoc
    const [a, b] = got.items.map((i) => i.pos.lg!)
    expect(overlaps(a, b)).toBe(false)
    expect(got.items.every((i) => i.pos.sm && i.pos.md && i.pos.lg)).toBe(true)
  })
  it('refuses invalid documents with the failing path, a taken id and the row cap', () => {
    expect(() => createLayout({ doc: { ...doc(), name: '' } }, db)).toThrow(LayoutValidationError)
    createLayout({ doc: doc() }, db)
    expect(() => createLayout({ doc: doc() }, db)).toThrow(LayoutConflictError)
    for (let i = 1; i < MAX_LAYOUTS; i++) createLayout({ doc: doc(`l-${i}`) }, db)
    expect(() => createLayout({ doc: doc('one-too-many') }, db)).toThrow(/Too many/)
  })
  it('detects a stale save and refuses id or surface changes', () => {
    const { updatedAt } = createLayout({ doc: doc() }, db)
    saveLayout(
      'morning',
      { doc: doc('morning', { name: 'Morning 2' }), expectedUpdatedAt: updatedAt },
      db,
    )
    expect(() => saveLayout('morning', { doc: doc(), expectedUpdatedAt: updatedAt }, db)).toThrow(
      /another device/,
    )
    expect(() => saveLayout('morning', { doc: doc('other') }, db)).toThrow(LayoutValidationError)
    expect(() => saveLayout('morning', { doc: doc('morning', { surface: 'page' }) }, db)).toThrow(
      LayoutValidationError,
    )
  })
  it('duplicates, renames, reorders and archives; re-creating an archived id restores it', () => {
    createLayout({ doc: doc() }, db)
    duplicateLayout('morning', 'exam-week', 'Exam week', db)
    renameLayout('exam-week', 'Exam week 2', db)
    reorderLayouts(['exam-week', 'morning'], db)
    expect(listLayouts('dashboard', db).map((l) => l.id)).toEqual(['exam-week', 'morning'])
    expect(listLayouts('dashboard', db)[0].name).toBe('Exam week 2')
    expect(archiveLayout('exam-week', db)).toBe(true)
    expect(archiveLayout('exam-week', db)).toBe(false)
    expect(listLayouts('dashboard', db).map((l) => l.id)).toEqual(['morning'])
    createLayout({ doc: doc('exam-week') }, db)
    expect(listLayouts('dashboard', db)).toHaveLength(2)
  })
})
