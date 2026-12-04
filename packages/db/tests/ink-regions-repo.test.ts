/** Migration 673 and the ink regions repository (spec 18.55 ZNE-001..008, section 6 slice S6-Q). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMigrationContext } from '../src/migrations'
import { inkRegionsMigration } from '../src/migrations/673-ink-regions'
import { getRawDb, initDb, inkRegionsRepo, setDb } from '../src/index'
import { MAX_REGIONS_PER_PAGE } from '@learning-hub/core/zones/index'

const now = new Date('2026-12-04T09:00:00Z')
const base = { ownerType: 'page', ownerId: 'ink-main', authorId: 'u1' }
const draft = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  page: 0,
  label: 'Diagram',
  rect: { x: 0.1, y: 0.2, w: 0.3, h: 0.1 },
  ...over,
})

beforeEach(async () => {
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'ink-regions-')), 'db.sqlite') })
  setDb(db)
  inkRegionsMigration.up(createMigrationContext(getRawDb()))
  // Idempotent: a second run changes nothing and does not throw.
  inkRegionsMigration.up(createMigrationContext(getRawDb()))
})

describe('ink regions repository', () => {
  it('stores a region with the page and reloads it with the same fractions', () => {
    const saved = inkRegionsRepo.saveRegionChecked({ ...base, draft: draft('a') }, { now })
    expect(saved).toMatchObject({ ok: true, created: true })
    expect(inkRegionsRepo.listRegions('page', 'ink-main', 0)).toEqual([
      {
        id: 'a',
        page: 0,
        label: 'Diagram',
        kind: 'text',
        rect: { x: 0.1, y: 0.2, w: 0.3, h: 0.1 },
        text: '',
        noteIds: [],
      },
    ])
    expect(inkRegionsRepo.listRegions('page', 'ink-main', 1)).toEqual([])
  })

  it('refuses an empty label and an empty region with the named code, and stores nothing', () => {
    expect(
      inkRegionsRepo.saveRegionChecked({ ...base, draft: draft('a', { label: ' ' }) }),
    ).toEqual({
      ok: false,
      error: 'label_required',
    })
    expect(
      inkRegionsRepo.saveRegionChecked({
        ...base,
        draft: draft('a', { rect: { x: 0, y: 0, w: 0, h: 0.2 } }),
      }),
    ).toEqual({ ok: false, error: 'empty_region' })
    expect(inkRegionsRepo.listRegions('page', 'ink-main', 0)).toEqual([])
  })

  it('replaces a region under its id for a move, a relabel and a kind change', () => {
    inkRegionsRepo.saveRegionChecked({ ...base, draft: draft('a') }, { now })
    const again = inkRegionsRepo.saveRegionChecked(
      {
        ...base,
        draft: draft('a', {
          label: 'Proof',
          kind: 'math',
          rect: { x: 0.9, y: 0.5, w: 0.3, h: 0.2 },
        }),
      },
      { now },
    )
    expect(again).toMatchObject({ ok: true, created: false })
    const [r] = inkRegionsRepo.listRegions('page', 'ink-main', 0)
    expect(r).toMatchObject({ label: 'Proof', kind: 'math' })
    expect(r!.rect.x).toBeCloseTo(0.7, 10)
    expect(inkRegionsRepo.listRegions('page', 'ink-main', 0)).toHaveLength(1)
  })

  it('removes with a tombstone and undo brings the same id and label back', () => {
    inkRegionsRepo.saveRegionChecked(
      { ...base, draft: draft('keep-me', { label: 'Keep' }) },
      { now },
    )
    const removed = inkRegionsRepo.removeRegion('page', 'ink-main', 0, 'keep-me', { now })
    expect(removed).toMatchObject({ id: 'keep-me', label: 'Keep' })
    expect(inkRegionsRepo.listRegions('page', 'ink-main', 0)).toEqual([])
    const row = getRawDb().prepare('SELECT deleted_at d FROM ink_regions').get() as {
      d: string | null
    }
    expect(row.d).not.toBeNull()
    expect(inkRegionsRepo.removeRegion('page', 'ink-main', 0, 'keep-me')).toBeNull()
    expect(
      inkRegionsRepo.restoreRemovedRegion('page', 'ink-main', 0, 'keep-me', { now }),
    ).toMatchObject({
      id: 'keep-me',
      label: 'Keep',
    })
    expect(inkRegionsRepo.listRegions('page', 'ink-main', 0)).toHaveLength(1)
    expect(inkRegionsRepo.restoreRemovedRegion('page', 'ink-main', 0, 'keep-me')).toBeNull()
  })

  it('lists every live region with its owner and page for the search source', () => {
    inkRegionsRepo.saveRegionChecked({ ...base, draft: draft('a', { page: 2 }) }, { now })
    inkRegionsRepo.saveRegionChecked(
      { ...base, ownerType: 'note', ownerId: 'n:1', draft: draft('b') },
      { now },
    )
    inkRegionsRepo.removeRegion('page', 'ink-main', 2, 'a')
    const all = inkRegionsRepo.listAllRegions()
    expect(all.map((r) => [r.ownerType, r.ownerId, r.region.id, r.region.page])).toEqual([
      ['note', 'n:1', 'b', 0],
    ])
  })

  it('stops at the most regions a page can hold', () => {
    for (let i = 0; i < MAX_REGIONS_PER_PAGE; i++)
      inkRegionsRepo.saveRegionChecked({ ...base, draft: draft(`r${i}`) }, { now })
    expect(inkRegionsRepo.saveRegionChecked({ ...base, draft: draft('over') })).toEqual({
      ok: false,
      error: 'region_limit',
    })
    // Editing one that is already there is still allowed at the limit.
    expect(
      inkRegionsRepo.saveRegionChecked({ ...base, draft: draft('r0', { label: 'Renamed' }) }),
    ).toMatchObject({
      ok: true,
      created: false,
    })
  })
})
