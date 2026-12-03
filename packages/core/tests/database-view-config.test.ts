/** DBS-278: view config validation and repair on load, with the corrupted-config fixtures. */
import { describe, expect, it } from 'vitest'
import {
  addProperty,
  createDatabase,
  defaultViewConfig,
  loadViewConfig,
  saveViewConfig,
  type DatabaseState,
} from '../src/databases/index'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function seed(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Orders',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, { id: id(6), name: 'Code', type: 'text', config: {} })
  s = addProperty(s, { id: id(7), name: 'Total', type: 'number', config: {} })
  return s
}

describe('view config load and repair (DBS-278)', () => {
  it('leaves a valid config alone', () => {
    const s = seed()
    const config = defaultViewConfig([id(4), id(6)])
    const loaded = loadViewConfig(s, { layout: 'table', config })
    expect(loaded.reset).toBe(false)
    expect(loaded.repairs).toEqual([])
    expect(loaded.config.visiblePropertyIds).toEqual([id(4), id(6)])
    expect(loaded.layout).toBe('table')
  })

  it('drops a clause on a missing property and keeps the one that is still valid', () => {
    const s = seed()
    const config = {
      ...defaultViewConfig([id(4)]),
      filter: {
        op: 'and' as const,
        items: [
          { propertyId: id(6), operator: 'text.is' as const, value: 'A' },
          { propertyId: id(99), operator: 'text.is' as const, value: 'B' },
        ],
      },
    }
    const loaded = loadViewConfig(s, { layout: 'table', config })
    expect(loaded.repairs).toEqual([
      { kind: 'dropped_clause', propertyId: id(99), detail: 'missing_property' },
    ])
    expect(loaded.config.filter.items).toHaveLength(1)
  })

  it('drops a clause whose operator the property type cannot take', () => {
    const s = seed()
    const config = {
      ...defaultViewConfig([id(4)]),
      filter: {
        op: 'and' as const,
        items: [{ propertyId: id(7), operator: 'text.contains' as never, value: 'x' }],
      },
    }
    const loaded = loadViewConfig(s, { layout: 'table', config })
    expect(loaded.repairs[0]).toMatchObject({ kind: 'dropped_clause', propertyId: id(7) })
    expect(loaded.repairs[0]!.detail).toContain('unknown_operator')
    expect(loaded.config.filter.items).toHaveLength(0)
  })

  it('drops a sort, a visible property and a group that no longer exist', () => {
    const s = seed()
    const config = {
      ...defaultViewConfig([id(4), id(98)]),
      sorts: [{ propertyId: id(97), direction: 'asc' as const }],
      groupBy: id(96),
    }
    const loaded = loadViewConfig(s, { layout: 'table', config })
    const kinds = loaded.repairs.map((r) => r.kind).sort()
    expect(kinds).toEqual(['cleared_group', 'dropped_sort', 'dropped_visible_property'])
    expect(loaded.config.visiblePropertyIds).toEqual([id(4)])
    expect(loaded.config.sorts).toEqual([])
    expect(loaded.config.groupBy).toBeNull()
  })

  it('preserves fields from a newer version through a save (forward compatibility)', () => {
    const s = seed()
    const stored = {
      ...defaultViewConfig([id(4)]),
      futureField: { mode: 'compact' },
      anotherOne: 7,
    }
    const loaded = loadViewConfig(s, { layout: 'table', config: stored })
    expect(loaded.extra).toEqual({ futureField: { mode: 'compact' }, anotherOne: 7 })
    const saved = saveViewConfig(loaded.config, loaded.extra)
    expect(saved.futureField).toEqual({ mode: 'compact' })
    expect(saved.anotherOne).toBe(7)
    expect(saved.version).toBe(1)
  })

  it('falls back to the default grid and keeps the raw config when it cannot be read', () => {
    const s = seed()
    for (const bad of [null, 'nonsense', { version: 2 }, { version: 1, visiblePropertyIds: 'x' }]) {
      const loaded = loadViewConfig(s, { layout: 'board', config: bad })
      expect(loaded.reset).toBe(true)
      expect(loaded.layout).toBe('table')
      expect(loaded.raw).toEqual(bad)
      expect(loaded.config.visiblePropertyIds).toEqual([id(4), id(6), id(7)])
      expect(loaded.config.filter).toEqual({ op: 'and', items: [] })
    }
  })

  it('resets an unknown layout to the table without touching the config', () => {
    const s = seed()
    const loaded = loadViewConfig(s, { layout: 'hologram', config: defaultViewConfig([id(4)]) })
    expect(loaded.reset).toBe(false)
    expect(loaded.layout).toBe('table')
    expect(loaded.repairs).toEqual([{ kind: 'reset_layout', detail: 'hologram' }])
  })
})
