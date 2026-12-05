/** Designer template packs: install, update and removal (DSG-400). */
import { describe, expect, it } from 'vitest'
import {
  DESIGNER_PACK_VERSION,
  MAX_PACK_BYTES,
  MAX_SAMPLE_ROWS,
  installPlan,
  packReadOnly,
  removalPlan,
  updatePlan,
  validatePack,
  type DesignerPack,
  type InstalledItem,
} from '../src/designer/pack-install'

const pack: DesignerPack = {
  v: 1,
  id: 'study-pack',
  name: 'Study pack',
  items: [
    { id: 'today', kind: 'layout', name: 'Today' },
    { id: 'course-page', kind: 'page-template', name: 'Course page', direction: 'rtl' },
  ],
  requires: ['design-system:default'],
}

describe('validation', () => {
  it('accepts a well formed pack', () => {
    expect(DESIGNER_PACK_VERSION).toBe(1)
    expect(validatePack(pack)).toEqual({ ok: true, problems: [] })
  })

  it('names every problem before any write', () => {
    const bad = validatePack(
      { ...pack, v: 9, id: '', name: '', items: [], bytes: MAX_PACK_BYTES + 1 },
      MAX_SAMPLE_ROWS + 1,
    )
    expect(bad.ok).toBe(false)
    expect(new Set(bad.problems)).toEqual(
      new Set([
        'unsupported-version',
        'missing-id',
        'missing-name',
        'no-items',
        'too-large',
        'sample-data-too-large',
      ]),
    )
  })

  it('rejects a duplicate item id', () => {
    expect(validatePack({ ...pack, items: [pack.items[0], pack.items[0]] }).problems).toContain(
      'duplicate-item-id',
    )
  })
})

describe('install', () => {
  it('creates new ids, never overwrites, and records where each item came from', () => {
    const plan = installPlan(pack, {
      existingIds: ['today'],
      availableRequires: ['design-system:default'],
      nextId: (item) => item.id,
    })
    expect(plan.items[0].localId).toBe('today-1')
    expect(plan.items[1]).toMatchObject({
      localId: 'course-page',
      packId: 'study-pack',
      packVersion: 1,
      editedSinceInstall: false,
    })
    expect(plan.missingRequires).toEqual([])
  })

  it('installs with the default theme and lists a missing design system', () => {
    const plan = installPlan(pack, {
      existingIds: [],
      availableRequires: [],
      nextId: (item) => `new-${item.id}`,
    })
    expect(plan.missingRequires).toEqual(['design-system:default'])
    expect(plan.items.map((i) => i.localId)).toEqual(['new-today', 'new-course-page'])
  })

  it('keeps the pack direction on each item', () => {
    const plan = installPlan(pack, {
      existingIds: [],
      availableRequires: [],
      nextId: (item) => item.id,
    })
    expect(plan.items[1].direction).toBe('rtl')
    expect(plan.items[0].direction).toBe('ltr')
  })
})

describe('update', () => {
  const installed: InstalledItem[] = [
    {
      localId: 'l1',
      itemId: 'today',
      packId: 'study-pack',
      packVersion: 1,
      editedSinceInstall: false,
    },
    {
      localId: 'l2',
      itemId: 'course-page',
      packId: 'study-pack',
      packVersion: 1,
      editedSinceInstall: true,
    },
  ]

  it('lists changed items and skips ones the user edited', () => {
    const plan = updatePlan({ ...pack, v: 2 }, installed)
    expect(plan.changed).toEqual([{ itemId: 'today', localId: 'l1', from: 1, to: 2 }])
    expect(plan.skipped).toEqual([
      { itemId: 'course-page', localId: 'l2', reason: 'edited-since-install' },
    ])
  })

  it('changes nothing when the pack version has not moved', () => {
    expect(updatePlan(pack, installed)).toEqual({ changed: [], skipped: [] })
  })

  it('marks a built-in pack read only', () => {
    expect(packReadOnly({ ...pack, builtIn: true })).toBe(true)
    expect(packReadOnly(pack)).toBe(false)
  })
})

describe('removal', () => {
  it('removes only what the pack created and still owns', () => {
    const installed: InstalledItem[] = [
      {
        localId: 'l1',
        itemId: 'today',
        packId: 'study-pack',
        packVersion: 1,
        editedSinceInstall: false,
      },
      {
        localId: 'l2',
        itemId: 'course-page',
        packId: 'study-pack',
        packVersion: 1,
        editedSinceInstall: true,
      },
      {
        localId: 'l3',
        itemId: 'mine',
        packId: 'other-pack',
        packVersion: 1,
        editedSinceInstall: false,
      },
    ]
    expect(removalPlan(installed, 'study-pack')).toEqual({ remove: ['l1'], keep: ['l2'] })
  })
})
