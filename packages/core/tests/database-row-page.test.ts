import { describe, expect, it } from 'vitest'
import {
  ACTIVITY_PAGE_SIZE,
  PANEL,
  clampPanelWidth,
  headerPinnedProperties,
  navigationShortcut,
  panelPlacement,
  parseRowUrl,
  pinnedRender,
  propertySection,
  propertySummary,
  rememberedPanelWidth,
  rowActivity,
  rowBacklinks,
  rowMenuActions,
  rowNavigation,
  rowOpenMode,
  rowUrl,
  rowUrlState,
  type BacklinkEntry,
  type RowCommentEntry,
  type RowHistoryEntry,
} from '../src/databases/row-page'
import type { DatabaseProperty, DatabaseRow, DatabaseState } from '../src/databases/types'

/** DBS-344 to DBS-353: the row page and panel model. */

const properties: DatabaseProperty[] = [
  { id: 'p-title', name: 'Title', type: 'title', config: {}, position: 'a', deletedAt: null },
  { id: 'p-amount', name: 'Amount', type: 'number', config: {}, position: 'b', deletedAt: null },
  {
    id: 'p-notes',
    name: 'Notes',
    type: 'text',
    config: { description: 'Free text' } as DatabaseProperty['config'],
    position: 'c',
    deletedAt: null,
  },
  {
    id: 'p-course',
    name: 'Course',
    type: 'relation',
    config: { relationId: 'db-courses' },
    position: 'd',
    deletedAt: null,
  },
  {
    id: 'p-total',
    name: 'Total',
    type: 'formula',
    config: { formula: 'prop("Amount") * 2' },
    position: 'e',
    deletedAt: null,
  },
  {
    id: 'p-created',
    name: 'Created',
    type: 'created_time',
    config: {},
    position: 'f',
    deletedAt: null,
  },
]

const row: DatabaseRow = {
  id: 'row-1',
  pageId: 'page-1',
  title: 'Invoice',
  values: { 'p-amount': 12.5, 'p-notes': '', 'p-course': ['course-1'] },
  position: 'a',
  createdAt: 1,
  updatedAt: 2,
  deletedAt: null,
}

const state: Pick<DatabaseState, 'properties'> = { properties }

describe('DBS-344 panel layout', () => {
  it('docks inline-end and clamps the width to its bounds', () => {
    expect(panelPlacement('ltr', 1280)).toBe('inline-end')
    expect(panelPlacement('rtl', 1280)).toBe('inline-end')
    expect(clampPanelWidth(100)).toBe(PANEL.minWidth)
    expect(clampPanelWidth(5000)).toBe(PANEL.maxWidth)
    expect(clampPanelWidth(480)).toBe(480)
    expect(rememberedPanelWidth(null)).toBe(PANEL.defaultWidth)
    expect(rememberedPanelWidth(9999)).toBe(PANEL.maxWidth)
  })

  it('becomes a sheet under 768 px', () => {
    expect(panelPlacement('ltr', 767)).toBe('sheet')
    expect(panelPlacement('ltr', 768)).toBe('inline-end')
  })
})

describe('DBS-345 property section', () => {
  it('lists every property in database order, empty ones included', () => {
    const items = propertySection(state, row)
    expect(items.map((item) => item.property.name)).toEqual([
      'Title',
      'Amount',
      'Notes',
      'Course',
      'Total',
      'Created',
    ])
    expect(items.find((item) => item.property.name === 'Notes')?.empty).toBe(true)
  })

  it('marks computed properties read-only with their source', () => {
    const items = propertySection(state, row)
    expect(items.find((item) => item.property.name === 'Total')).toMatchObject({
      readOnly: true,
      source: 'formula',
    })
    expect(items.find((item) => item.property.name === 'Created')?.source).toBe('stamp')
    expect(items.find((item) => item.property.name === 'Amount')?.readOnly).toBe(false)
  })

  it('shows the info icon only when a description exists', () => {
    const items = propertySection(state, row)
    expect(items.find((item) => item.property.name === 'Notes')?.described).toBe(true)
    expect(items.find((item) => item.property.name === 'Amount')?.described).toBe(false)
  })

  it('counts properties and empties for the collapsed summary', () => {
    expect(propertySummary(state, row)).toEqual({
      total: 6,
      empty: 1,
      text: { properties: 6, empty: 1 },
    })
  })

  it('reads computed empties from the computed table when the caller has one', () => {
    const computed = propertySummary(state, row, {
      computed: (propertyId) => (propertyId === 'p-total' ? null : undefined),
    })
    expect(computed.empty).toBe(2)
    expect(
      propertySection(state, row, { computed: () => 25 }).find(
        (item) => item.property.name === 'Total',
      )?.empty,
    ).toBe(false)
  })
})

describe('DBS-346 header pins', () => {
  it('caps the header at four properties and keeps database order of the pinned list', () => {
    const pinned = headerPinnedProperties(state, [
      'p-amount',
      'p-notes',
      'p-course',
      'p-total',
      'p-created',
    ])
    expect(pinned.map((property) => property.name)).toEqual(['Amount', 'Notes', 'Course', 'Total'])
  })

  it('drops a pinned property that was deleted and ignores a duplicate id', () => {
    const withDeleted = [
      ...properties,
      { ...properties[1], id: 'p-gone', name: 'Gone', deletedAt: 5 } as DatabaseProperty,
    ]
    expect(
      headerPinnedProperties({ properties: withDeleted }, ['p-gone', 'p-amount', 'p-amount']).map(
        (p) => p.name,
      ),
    ).toEqual(['Amount'])
  })

  it('renders relations and multi-selects as chips, others compact', () => {
    expect(pinnedRender(properties[3] as DatabaseProperty)).toBe('chips')
    expect(pinnedRender(properties[1] as DatabaseProperty)).toBe('compact')
  })
})

describe('DBS-348 navigation', () => {
  const order = ['a', 'b', 'c', 'd']

  it('walks the snapshot order without wrapping', () => {
    expect(rowNavigation(order, 'a')).toMatchObject({ previousId: null, nextId: 'b', index: 0 })
    expect(rowNavigation(order, 'd')).toMatchObject({ previousId: 'c', nextId: null, index: 3 })
  })

  it('skips a row deleted mid-session', () => {
    const nav = rowNavigation(order, 'c', (id) => id !== 'b')
    expect(nav.previousId).toBe('a')
    expect(nav.order).toEqual(['a', 'c', 'd'])
  })

  it('returns no neighbours for a row outside the order', () => {
    expect(rowNavigation(order, 'zzz')).toMatchObject({ previousId: null, nextId: null, index: -1 })
  })

  it('maps Alt+Arrow to previous and next', () => {
    expect(navigationShortcut('ArrowUp', true)).toBe('previous')
    expect(navigationShortcut('ArrowDown', true)).toBe('next')
    expect(navigationShortcut('ArrowDown', false)).toBeNull()
    expect(navigationShortcut('ArrowLeft', true)).toBeNull()
  })
})

describe('DBS-350 activity tab', () => {
  const history: RowHistoryEntry[] = [
    {
      id: 'h1',
      at: 100,
      actorId: 'u1',
      actorName: 'Ahmed',
      kind: 'history',
      propertyName: 'Amount',
      before: '1',
      after: '2',
    },
    {
      id: 'h2',
      at: 300,
      actorId: 'u1',
      actorName: 'Ahmed',
      kind: 'history',
      propertyName: 'Notes',
    },
  ]
  const comments: RowCommentEntry[] = [
    { id: 'c1', at: 200, actorId: 'u2', actorName: 'Sara', kind: 'comment', text: 'Looks right' },
  ]

  it('merges history and comments newest first', () => {
    expect(rowActivity(history, comments).entries.map((entry) => entry.id)).toEqual([
      'h2',
      'c1',
      'h1',
    ])
  })

  it('filters to comments only and history only', () => {
    expect(
      rowActivity(history, comments, { filter: 'comments' }).entries.map((entry) => entry.id),
    ).toEqual(['c1'])
    expect(
      rowActivity(history, comments, { filter: 'history' }).entries.map((entry) => entry.id),
    ).toEqual(['h2', 'h1'])
  })

  it('paginates at fifty and reports more', () => {
    const many: RowHistoryEntry[] = Array.from({ length: ACTIVITY_PAGE_SIZE + 5 }, (_, index) => ({
      id: `h${index}`,
      at: index,
      actorId: 'u1',
      actorName: 'Ahmed',
      kind: 'history',
    }))
    const page = rowActivity(many, [])
    expect(page.entries.length).toBe(ACTIVITY_PAGE_SIZE)
    expect(page.hasMore).toBe(true)
    expect(rowActivity(many, [], { limit: 1000 }).hasMore).toBe(false)
  })

  it('puts a comment on a change after the change when the times tie', () => {
    const sameTime: RowHistoryEntry[] = [
      { id: 'h', at: 50, actorId: 'u1', actorName: 'A', kind: 'history' },
    ]
    const sameComment: RowCommentEntry[] = [
      { id: 'c', at: 50, actorId: 'u2', actorName: 'B', kind: 'comment', text: 'why?' },
    ]
    expect(rowActivity(sameTime, sameComment).entries.map((entry) => entry.id)).toEqual(['c', 'h'])
  })
})

describe('DBS-351 backlinks', () => {
  const relation: BacklinkEntry = {
    id: 'b1',
    sourceId: 'row-9',
    label: 'Course',
    context: 'Course',
    unreadable: false,
  }
  const mention: BacklinkEntry = {
    id: 'b2',
    sourceId: 'block-3',
    label: 'Term plan',
    context: 'Mention',
    unreadable: false,
  }
  const hidden: BacklinkEntry = {
    id: 'b3',
    sourceId: 'row-7',
    label: 'Secret',
    context: 'Course',
    unreadable: true,
  }

  it('groups relations and mentions, counting unreadable sources instead of listing them', () => {
    const links = rowBacklinks([relation, hidden], [mention])
    expect(links.relations.map((entry) => entry.id)).toEqual(['b1'])
    expect(links.mentions.map((entry) => entry.id)).toEqual(['b2'])
    expect(links.unreadable).toBe(1)
    expect(links.empty).toBe(false)
  })

  it('is empty when nothing readable points here', () => {
    expect(rowBacklinks([hidden], []).empty).toBe(true)
  })
})

describe('DBS-352 row menu', () => {
  it('offers the full set to an editor with templates', () => {
    expect(
      rowMenuActions({ canEdit: true, locked: false, canDelete: true, hasTemplates: true }),
    ).toEqual(['open_as_page', 'copy_link', 'duplicate', 'apply_template', 'delete'])
  })

  it('hides what the caller may not use, and never offers a move between databases', () => {
    const actions = rowMenuActions({
      canEdit: false,
      locked: false,
      canDelete: false,
      hasTemplates: true,
    })
    expect(actions).toEqual(['open_as_page', 'copy_link'])
    expect(actions).not.toContain('move_database')
  })

  it('hides edits on a locked database', () => {
    expect(
      rowMenuActions({ canEdit: true, locked: true, canDelete: true, hasTemplates: true }),
    ).toEqual(['open_as_page', 'copy_link'])
  })
})

describe('DBS-353 deep links', () => {
  it('builds the row URL and keeps existing query parameters', () => {
    expect(rowUrl('/databases/db-1', 'row-1')).toBe('/databases/db-1?row=row-1')
    expect(rowUrl('/databases/db-1?view=v-2', 'row-1')).toBe('/databases/db-1?view=v-2&row=row-1')
    expect(rowUrl('/databases/db-1#cell', 'row-1')).toBe('/databases/db-1?row=row-1')
  })

  it('reads the row id back out of a URL', () => {
    expect(parseRowUrl('/databases/db-1?row=row-1')).toBe('row-1')
    expect(parseRowUrl('/databases/db-1')).toBeNull()
    expect(parseRowUrl('/databases/db-1?row=')).toBeNull()
  })

  it('opens as a page cold and as a panel from inside a view', () => {
    expect(rowOpenMode({ fromView: false })).toBe('page')
    expect(rowOpenMode({ fromView: true })).toBe('panel')
  })

  it('shows the trash state for a deleted row and the gone state for a missing one', () => {
    expect(rowUrlState({ deletedAt: 5 })).toEqual({ kind: 'trashed', restorable: true })
    expect(rowUrlState({ deletedAt: null })).toEqual({ kind: 'live' })
    expect(rowUrlState(null)).toEqual({ kind: 'gone' })
  })
})
