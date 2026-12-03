import { describe, expect, it } from 'vitest'
import {
  PROPERTY_TYPES,
  addProperty,
  addRow,
  cellLink,
  cellText,
  createDatabase,
  DEFAULT_IMPORT_LOCALE,
  parseImportCell,
  propertySpec,
  setCell,
  validateClause,
  type DatabaseState,
} from '../src/databases/index'

/**
 * DBS-016 wired in: URL and email are property types, and what a cell may link to comes from one
 * place, cellLink, which the grid reads. These cases go through the database model, not only the
 * link-values module.
 */
const NOW = Date.UTC(2026, 11, 1, 12, 0, 0)
const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function seeded(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Contacts',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, { id: id(6), name: 'Site', type: 'url', config: {} })
  s = addProperty(s, { id: id(7), name: 'Mail', type: 'email', config: {} })
  s = addRow(s, { id: id(10), pageId: id(11), title: 'Ada', values: {} }, NOW)
  return s
}
const prop = (s: DatabaseState, n: number) => s.properties.find((p) => p.id === id(n))!

describe('DBS-016 url and email property types', () => {
  it('are registered property types with a spec', () => {
    expect(PROPERTY_TYPES).toContain('url')
    expect(PROPERTY_TYPES).toContain('email')
    expect(propertySpec('url').computed).toBe(false)
    expect(propertySpec('email').operators).toContain('contains')
  })

  it('a safe web address stored in a cell links, and an email links as mailto', () => {
    let s = seeded()
    s = setCell(s, id(10), id(6), ' https://example.com/a?b=1 ', NOW)
    s = setCell(s, id(10), id(7), 'ada@example.com', NOW)
    expect(cellLink(s.rows[0], prop(s, 6))).toEqual({
      href: 'https://example.com/a?b=1',
      warning: null,
    })
    expect(cellLink(s.rows[0], prop(s, 7))).toEqual({
      href: 'mailto:ada@example.com',
      warning: null,
    })
  })

  it.each(['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,<b>x</b>', 'file:///etc/passwd'])(
    'a typed %j is saved as text, never becomes a link, and carries a warning',
    (raw) => {
      let s = seeded()
      s = setCell(s, id(10), id(6), raw, NOW)
      expect(cellText(s.rows[0], prop(s, 6))).toBe(raw)
      const link = cellLink(s.rows[0], prop(s, 6))
      expect(link.href).toBeNull()
      expect(link.warning).not.toBeNull()
    },
  )

  it('a malformed email is kept as text with a warning', () => {
    let s = seeded()
    s = setCell(s, id(10), id(7), 'not-an-email', NOW)
    expect(cellLink(s.rows[0], prop(s, 7))).toEqual({ href: null, warning: 'invalid_email' })
  })

  it('an unwritten or cleared cell has no link and no warning', () => {
    let s = seeded()
    expect(cellLink(s.rows[0], prop(s, 6))).toEqual({ href: null, warning: null })
    s = setCell(s, id(10), id(6), '', NOW)
    expect(cellLink(s.rows[0], prop(s, 6))).toEqual({ href: null, warning: null })
  })

  it('other property types never link, even when the text looks like a URL', () => {
    let s = seeded()
    s = addProperty(s, { id: id(8), name: 'Note', type: 'text', config: {} })
    s = setCell(s, id(10), id(8), 'https://example.com', NOW)
    expect(cellLink(s.rows[0], prop(s, 8))).toEqual({ href: null, warning: null })
  })

  it('an imported value is kept as text and an unsafe one still does not link', () => {
    const s = seeded()
    const imported = parseImportCell('javascript:alert(1)', prop(s, 6), DEFAULT_IMPORT_LOCALE)
    expect(imported).toBe('javascript:alert(1)')
    const row = setCell(s, id(10), id(6), imported, NOW).rows[0]
    expect(cellLink(row, prop(s, 6)).href).toBeNull()
    expect(parseImportCell('', prop(s, 6), DEFAULT_IMPORT_LOCALE)).toBe('')
  })

  it('filters like text: contains is a valid operator for both types', () => {
    const s = seeded()
    expect(() =>
      validateClause(prop(s, 6), { propertyId: id(6), operator: 'contains', value: 'example' }),
    ).not.toThrow()
  })
})
