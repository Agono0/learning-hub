/** Migrations 385 and 386 and the ink repository (spec 18/01 INK-001, INK-002). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMigrationContext } from '../src/migrations'
import { inkPagesMigration } from '../src/migrations/385-ink-pages'
import { inkPresetsMigration } from '../src/migrations/386-ink-presets'
import { getRawDb, initDb, inkRepo, setDb, type LearningHubDB } from '../src/index'
import { defaultPresets } from '@learning-hub/core/ink/presets'

let db: LearningHubDB
const now = new Date('2026-12-01T09:00:00Z')
const later = (s: number) => new Date(now.getTime() + s * 1000)
const stroke = (id: string) => ({ id, payload: { v: 1, id } })

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'ink-')), 'db.sqlite') })
  setDb(db)
  inkPagesMigration.up(createMigrationContext(getRawDb()))
  inkPresetsMigration.up(createMigrationContext(getRawDb()))
  // Idempotent: a second run changes nothing and does not throw.
  inkPagesMigration.up(createMigrationContext(getRawDb()))
  inkPresetsMigration.up(createMigrationContext(getRawDb()))
})

const base = { ownerType: 'note', ownerId: 'n1', width: 1000, height: 640, authorId: 'u1' }

describe('pages and strokes', () => {
  it('needs a size to create a page', () => {
    expect(inkRepo.savePageChecked({ ownerType: 'note', ownerId: 'n1', authorId: 'u1' })).toEqual({
      ok: false,
      error: 'size-required',
    })
    expect(inkRepo.getPage('note', 'n1')).toBeNull()
  })

  it('reloads the same strokes in the same order', () => {
    const batch = Array.from({ length: 500 }, (_, i) => stroke(`s${i}`))
    const r = inkRepo.savePageChecked({ ...base, append: batch }, { now })
    expect(r).toMatchObject({ ok: true, created: true, appended: 500 })
    const view = inkRepo.getPage('note', 'n1')!
    expect(view.strokes.map((s) => s.id)).toEqual(batch.map((s) => s.id))
    expect(view.page.width).toBe(1000)
  })

  it('treats a re-sent stroke id as a no-op', () => {
    inkRepo.savePageChecked({ ...base, append: [stroke('a')] }, { now })
    const again = inkRepo.savePageChecked({ ...base, append: [stroke('a'), stroke('b')] }, { now })
    expect(again).toMatchObject({ appended: 1, liveStrokes: 2 })
  })

  it('updates an edited stroke in place and revives a removed one under its id', () => {
    inkRepo.savePageChecked({ ...base, append: [stroke('a'), stroke('b')] }, { now })
    const edited = inkRepo.savePageChecked(
      { ...base, append: [{ id: 'a', payload: { v: 1, moved: true } }] },
      { now },
    )
    expect(edited).toMatchObject({ appended: 1, liveStrokes: 2 })
    let view = inkRepo.getPage('note', 'n1')!
    expect(view.strokes.map((s) => s.id)).toEqual(['a', 'b'])
    expect(view.strokes[0]!.payload).toEqual({ v: 1, moved: true })
    inkRepo.savePageChecked({ ...base, remove: ['a'] }, { now })
    inkRepo.savePageChecked({ ...base, append: [stroke('a')] }, { now })
    view = inkRepo.getPage('note', 'n1')!
    expect(view.strokes.map((s) => s.id)).toEqual(['a', 'b'])
  })

  it('removes by tombstone and resizes without losing strokes', () => {
    inkRepo.savePageChecked({ ...base, append: [stroke('a'), stroke('b')] }, { now })
    const r = inkRepo.savePageChecked(
      {
        ownerType: 'note',
        ownerId: 'n1',
        authorId: 'u1',
        remove: ['a', 'zzz'],
        width: 800,
        height: 600,
      },
      { now: later(1) },
    )
    expect(r).toMatchObject({ ok: true, created: false, removed: 1, liveStrokes: 1 })
    const view = inkRepo.getPage('note', 'n1')!
    expect(view.strokes.map((s) => s.id)).toEqual(['b'])
    expect(view.page.width).toBe(800)
    const raw = getRawDb().prepare('SELECT count(*) n FROM ink_strokes').get() as { n: number }
    expect(raw.n).toBe(2)
  })

  it('keeps pages of different numbers and owners apart', () => {
    inkRepo.savePageChecked({ ...base, pageNo: 0, append: [stroke('a')] }, { now })
    inkRepo.savePageChecked({ ...base, pageNo: 1, append: [stroke('a'), stroke('b')] }, { now })
    inkRepo.savePageChecked({ ...base, ownerId: 'n2', append: [stroke('c')] }, { now })
    expect(inkRepo.getPage('note', 'n1', 0)!.strokes).toHaveLength(1)
    expect(inkRepo.getPage('note', 'n1', 1)!.strokes).toHaveLength(2)
    expect(inkRepo.getPage('note', 'n2')!.strokes.map((s) => s.id)).toEqual(['c'])
  })

  it('undo removes exactly one stroke of the caller, redo restores it with the same id', () => {
    inkRepo.savePageChecked({ ...base, append: [stroke('a'), stroke('b'), stroke('c')] }, { now })
    inkRepo.savePageChecked({ ...base, authorId: 'u2', append: [stroke('x')] }, { now })
    expect(inkRepo.undoLast('note', 'n1', 'u1', 0, { now: later(1) })).toBe('c')
    expect(inkRepo.undoLast('note', 'n1', 'u1', 0, { now: later(2) })).toBe('b')
    expect(inkRepo.getPage('note', 'n1')!.strokes.map((s) => s.id)).toEqual(['a', 'x'])
    expect(inkRepo.redoLast('note', 'n1', 'u1')).toBe('b')
    expect(inkRepo.getPage('note', 'n1')!.strokes.map((s) => s.id)).toEqual(['a', 'b', 'x'])
    expect(inkRepo.redoLast('note', 'n1', 'u2')).toBeNull()
  })

  it('a new stroke after an undo clears redo', () => {
    inkRepo.savePageChecked({ ...base, append: [stroke('a'), stroke('b')] }, { now })
    inkRepo.undoLast('note', 'n1', 'u1', 0, { now: later(1) })
    inkRepo.savePageChecked({ ...base, append: [stroke('c')] }, { now: later(2) })
    expect(inkRepo.redoLast('note', 'n1', 'u1')).toBeNull()
  })

  it('undo with nothing to undo returns null', () => {
    expect(inkRepo.undoLast('note', 'none', 'u1')).toBeNull()
  })

  it('refuses a page past the stroke limit and rolls the batch back', () => {
    inkRepo.savePageChecked({ ...base, append: [stroke('a')] }, { now })
    const huge = Array.from({ length: 20001 }, (_, i) => stroke(`h${i}`))
    const r = inkRepo.savePageChecked({ ...base, append: huge }, { now })
    expect(r).toEqual({ ok: false, error: 'page-full' })
    expect(inkRepo.getPage('note', 'n1')!.strokes).toHaveLength(1)
  })
})

describe('presets', () => {
  const preset = { ...defaultPresets()[0]!, id: 'mine', name: 'Mine', sort: 3 }

  it('stores, updates and lists per user in order', () => {
    expect(inkRepo.savePreset('u1', preset, { now })).toEqual({ ok: true, created: true })
    expect(
      inkRepo.savePreset('u1', { ...preset, name: 'Renamed', colorSlots: ['#111111'] }, { now }),
    ).toEqual({
      ok: true,
      created: false,
    })
    inkRepo.savePreset('u1', { ...preset, id: 'first', sort: 0 }, { now })
    inkRepo.savePreset('u2', { ...preset, id: 'other' }, { now })
    const list = inkRepo.listPresets('u1')
    expect(list.map((p) => p.id)).toEqual(['first', 'mine'])
    expect(list[1]).toMatchObject({ name: 'Renamed', colorSlots: ['#111111'] })
    expect(inkRepo.listPresets('u2').map((p) => p.id)).toEqual(['other'])
  })

  it('persists a color slot reorder', () => {
    inkRepo.savePreset('u1', preset, { now })
    const reordered = { ...preset, colorSlots: [...preset.colorSlots].reverse() }
    inkRepo.savePreset('u1', reordered, { now })
    expect(inkRepo.listPresets('u1')[0]!.colorSlots).toEqual(reordered.colorSlots)
  })

  it('deletes by tombstone and lets the key be created again', () => {
    inkRepo.savePreset('u1', preset, { now })
    expect(inkRepo.deletePreset('u1', 'mine')).toBe(true)
    expect(inkRepo.deletePreset('u1', 'mine')).toBe(false)
    expect(inkRepo.listPresets('u1')).toEqual([])
    expect(inkRepo.savePreset('u1', preset, { now })).toEqual({ ok: true, created: true })
  })

  it('refuses a new preset past the limit', () => {
    for (let i = 0; i < inkRepo.MAX_STORED_PRESETS; i++)
      inkRepo.savePreset('u1', { ...preset, id: `p${i}` }, { now })
    expect(inkRepo.savePreset('u1', { ...preset, id: 'one-more' }, { now })).toEqual({
      ok: false,
      error: 'limit',
    })
  })
})

describe('two devices on the same page', () => {
  it('keeps both first strokes as two rows when their ids differ, and one row when a retry repeats an id', () => {
    inkRepo.savePageChecked(
      { ...base, authorId: 'device-a', append: [stroke('s-aaaaaaaaaa-0')] },
      { now },
    )
    inkRepo.savePageChecked(
      { ...base, authorId: 'device-b', append: [stroke('s-bbbbbbbbbb-0')] },
      { now },
    )
    inkRepo.savePageChecked(
      { ...base, authorId: 'device-a', append: [stroke('s-aaaaaaaaaa-0')] },
      { now },
    )
    const view = inkRepo.getPage('note', 'n1')!
    expect(view.strokes.map((s) => s.id).sort()).toEqual(['s-aaaaaaaaaa-0', 's-bbbbbbbbbb-0'])
    const rows = getRawDb().prepare('SELECT count(*) n FROM ink_strokes').get() as { n: number }
    expect(rows.n).toBe(2)
  })
})
