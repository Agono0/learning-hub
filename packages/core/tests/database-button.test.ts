import { describe, expect, it } from 'vitest'
import {
  addProperty,
  addRow,
  buttonBlocked,
  createDatabase,
  interpolateUrlTemplate,
  operatorsFor,
  resolveButtonRun,
  setCell,
  validateClause,
  type DatabaseState,
} from '../src/databases/index'

const NOW = Date.UTC(2026, 11, 1, 12, 0, 0)
const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function seeded(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Tasks',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, { id: id(6), name: 'Progress', type: 'number', config: {} })
  s = addProperty(s, {
    id: id(7),
    name: 'Open',
    type: 'button',
    config: { label: 'Open task', action: 'open_url', urlTemplate: 'https://example.com/{Title}' },
  })
  s = addRow(s, { id: id(10), pageId: id(11), title: 'Ship it', values: {} }, NOW)
  s = setCell(s, id(10), id(6), 42, NOW)
  return s
}

function prop(s: DatabaseState, pid: string) {
  return s.properties.find((p) => p.id === pid)!
}

describe('DBS-190 button property', () => {
  it('interpolates the title and a typed token from the row', () => {
    const s = seeded()
    const button = prop(s, id(7))
    const url = interpolateUrlTemplate(
      'https://example.com/{Title}?p={Number:Progress}',
      s.properties,
      s.rows[0],
    )
    expect(url).toBe('https://example.com/Ship%20it?p=42')
    expect(resolveButtonRun(button, s.properties, s.rows[0]).url).toBe(
      'https://example.com/Ship%20it',
    )
  })

  it('interpolates a missing value as empty, never as the literal placeholder', () => {
    const s = seeded()
    const url = interpolateUrlTemplate('https://example.com/{Nobody}', s.properties, s.rows[0])
    expect(url).toBe('https://example.com/')
    expect(url).not.toContain('{Nobody}')
  })

  it('carries the confirm text when the config sets one', () => {
    const s = seeded()
    const withConfirm = addProperty(s, {
      id: id(8),
      name: 'Delete',
      type: 'button',
      config: {
        label: 'Delete',
        action: 'open_url',
        urlTemplate: 'https://example.com/d',
        confirm: 'Delete this row?',
      },
    })
    const run = resolveButtonRun(
      prop(withConfirm, id(8)),
      withConfirm.properties,
      withConfirm.rows[0],
    )
    expect(run.confirm).toBe('Delete this row?')
    expect(resolveButtonRun(prop(s, id(7)), s.properties, s.rows[0]).confirm).toBeUndefined()
  })

  it('refuses to run in a read-only, locked or exported context', () => {
    const s = seeded()
    const button = prop(s, id(7))
    expect(buttonBlocked({ readOnly: true })).toBe('read_only')
    expect(buttonBlocked({ locked: true })).toBe('locked')
    expect(buttonBlocked({ exporting: true })).toBe('export')
    expect(buttonBlocked({})).toBeNull()
    expect(() => resolveButtonRun(button, s.properties, s.rows[0], { locked: true })).toThrow(
      /locked/,
    )
  })

  it('refuses an address that is not a web address', () => {
    let s = seeded()
    s = addProperty(s, {
      id: id(9),
      name: 'Bad',
      type: 'button',
      config: { label: 'Bad', action: 'open_url', urlTemplate: 'javascript:alert(1)' },
    })
    expect(() => resolveButtonRun(prop(s, id(9)), s.properties, s.rows[0])).toThrow(/address/)
  })

  it('hands off automation and template actions with their target', () => {
    let s = seeded()
    s = addProperty(s, {
      id: id(12),
      name: 'Run',
      type: 'button',
      config: { label: 'Run', action: 'run_automation', automationId: 'auto-1' },
    })
    s = addProperty(s, {
      id: id(13),
      name: 'Add',
      type: 'button',
      config: { label: 'Add', action: 'create_row', templateId: 'tpl-1' },
    })
    expect(resolveButtonRun(prop(s, id(12)), s.properties, s.rows[0])).toMatchObject({
      action: 'run_automation',
      targetId: 'auto-1',
    })
    expect(resolveButtonRun(prop(s, id(13)), s.properties, s.rows[0])).toMatchObject({
      action: 'create_row',
      targetId: 'tpl-1',
    })
  })

  it('rejects a button config that names no action, and a button cell write', () => {
    const s = seeded()
    expect(() =>
      addProperty(s, {
        id: id(14),
        name: 'Broken',
        type: 'button',
        config: { label: 'Broken' },
      }),
    ).toThrow(/action/)
    expect(() =>
      addProperty(s, {
        id: id(15),
        name: 'No target',
        type: 'button',
        config: { label: 'No target', action: 'run_automation' },
      }),
    ).toThrow(/automation/)
    // A button holds no value, so a cell write is refused like any other computed property.
    expect(() => setCell(s, id(10), id(7), 'x', NOW)).toThrow()
  })
})

describe('DBS-190 a button never behaves like a value', () => {
  it('refuses required, unique and rules, because there is nothing to fill in', () => {
    const s = seeded()
    expect(() =>
      addProperty(s, {
        id: id(20),
        name: 'Needed',
        type: 'button',
        config: {
          label: 'Needed',
          action: 'open_url',
          urlTemplate: 'https://x.test/',
          required: true,
        },
      }),
    ).toThrow(/Config is not valid/)
    expect(() =>
      addProperty(s, {
        id: id(21),
        name: 'Only once',
        type: 'button',
        config: {
          label: 'Only once',
          action: 'open_url',
          urlTemplate: 'https://x.test/',
          unique: true,
        },
      }),
    ).toThrow(/Config is not valid/)
  })

  it('offers no filter operator and cannot be a filter clause', () => {
    const s = seeded()
    expect(operatorsFor('button')).toEqual([])
    expect(() =>
      validateClause(prop(s, id(7)), { propertyId: id(7), operator: 'text.is', value: 'x' }),
    ).toThrow()
  })
})
