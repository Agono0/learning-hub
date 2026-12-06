import { describe, expect, it } from 'vitest'
import {
  TEMPLATE_SCHEMA_VERSION,
  TemplateError,
  applyDatabaseTemplate,
  applyRowTemplate,
  applyRowTemplateToRow,
  canEditTemplate,
  duplicateDatabase,
  galleryEntries,
  migrateTemplatePayload,
  newRowTemplateChoice,
  nextTemplateVersion,
  setDefaultRowTemplate,
  templateAppliedEvent,
  templatePayloadOf,
  templatePreview,
  validateTemplatePayload,
  type DatabaseTemplate,
  type DatabaseTemplatePayload,
  type RowTemplate,
} from '../src/databases/templates'
import type {
  DatabaseProperty,
  DatabaseRow,
  DatabaseState,
  DatabaseView,
} from '../src/databases/types'

/**
 * DBS-075 to DBS-084. Each case pins a rule from the entries, so a regression
 * names the rule it broke.
 */

const properties: DatabaseProperty[] = [
  { id: 'p-title', name: 'Title', type: 'title', config: {}, position: 'a', deletedAt: null },
  {
    id: 'p-amount',
    name: 'Amount',
    type: 'number',
    config: { decimals: 2 },
    position: 'b',
    deletedAt: null,
  },
  {
    id: 'p-course',
    name: 'Course',
    type: 'relation',
    config: { relationId: 'db-courses', twoWay: true } as DatabaseProperty['config'],
    position: 'c',
    deletedAt: null,
  },
]

const views: DatabaseView[] = [
  {
    id: 'v-table',
    name: 'All',
    layout: 'table',
    position: 'a',
    config: {} as DatabaseView['config'],
  },
  {
    id: 'v-board',
    name: 'Board',
    layout: 'board',
    position: 'b',
    config: {} as DatabaseView['config'],
  },
]

const rows: DatabaseRow[] = [
  {
    id: 'row-1',
    pageId: 'page-1',
    title: 'Invoice',
    values: { 'p-amount': 12.5, 'p-course': ['course-1'] },
    position: 'a',
    createdAt: 1,
    updatedAt: 2,
    deletedAt: null,
  },
]

const state: DatabaseState = {
  id: 'db-1',
  workspaceId: 'ws-1',
  pageId: 'page-db',
  title: 'Invoices',
  defaultViewId: 'v-table',
  properties,
  rows,
  views,
}

function mintFactory(prefix = 'new') {
  let index = 0
  return () => `${prefix}-${++index}`
}

function rowTemplate(overrides: Partial<RowTemplate> = {}): RowTemplate {
  return {
    id: 'rt-1',
    databaseId: 'db-1',
    name: 'Blank invoice',
    values: { 'p-amount': 0 },
    body: [{ id: 'block-1', type: 'paragraph', text: 'Terms' }],
    isDefault: false,
    position: 'a',
    ...overrides,
  }
}

function template(overrides: Partial<DatabaseTemplate> = {}): DatabaseTemplate {
  return {
    id: 'tpl-1',
    workspaceId: 'ws-1',
    name: 'Invoice tracker',
    payload: templatePayloadOf(state, { includeStarterRows: true }),
    createdBy: 'user-1',
    createdAt: 100,
    ...overrides,
  }
}

describe('DBS-075 template model', () => {
  it('snapshots schema, views and starter rows, and nothing of the instance', () => {
    const payload = templatePayloadOf(state, { includeStarterRows: true })
    expect(payload.properties.map((property) => property.name)).toEqual([
      'Title',
      'Amount',
      'Course',
    ])
    expect(payload.views.map((view) => view.layout)).toEqual(['table', 'board'])
    expect(payload.starterRows).toEqual([
      { title: 'Invoice', values: { 'p-amount': 12.5, 'p-course': ['course-1'] } },
    ])
    expect(Object.keys(payload)).not.toContain('permissions')
    expect(Object.keys(payload)).not.toContain('history')
    expect(Object.keys(payload)).not.toContain('lockLevel')
  })

  it('refuses a payload that carries instance state', () => {
    const payload = templatePayloadOf(state) as unknown as Record<string, unknown>
    for (const key of ['permissions', 'locks', 'grants', 'history', 'comments', 'backlinks']) {
      expect(() => validateTemplatePayload({ ...payload, [key]: [] })).toThrow(TemplateError)
    }
    expect(() => validateTemplatePayload({ ...payload, lockLevel: 'full' })).toThrow(/lockLevel/)
  })

  it('previews the first view and the starter row count', () => {
    const preview = templatePreview(templatePayloadOf(state, { includeStarterRows: true }))
    expect(preview.view?.layout).toBe('table')
    expect(preview.propertyCount).toBe(3)
    expect(preview.rowCount).toBe(1)
  })

  it('snapshots at creation: editing the source later does not change the template', () => {
    const payload = templatePayloadOf(state)
    const changed: DatabaseState = {
      ...state,
      properties: [
        ...state.properties,
        { id: 'p-new', name: 'Later', type: 'text', config: {}, position: 'd', deletedAt: null },
      ],
    }
    templatePayloadOf(changed)
    expect(payload.properties.map((property) => property.name)).toEqual([
      'Title',
      'Amount',
      'Course',
    ])
  })
})

describe('DBS-082 template versioning', () => {
  it('migrates an old payload to the current version', () => {
    const old = {
      version: 1,
      properties: [],
      views: [],
      automations: [{ id: 'a1', name: 'Rule', trigger: {}, actions: [] }],
    } as unknown as DatabaseTemplatePayload
    const migrated = migrateTemplatePayload(old)
    expect(migrated.version).toBe(TEMPLATE_SCHEMA_VERSION)
    expect(migrated.forms).toEqual([])
    expect(migrated.automations[0]?.enabled).toBe(true)
  })

  it('refuses a payload from a newer build', () => {
    expect(() =>
      validateTemplatePayload({ version: TEMPLATE_SCHEMA_VERSION + 1, properties: [], views: [] }),
    ).toThrow(/newer build/)
  })

  it('a new version of a template leaves the instance alone', () => {
    const original = template()
    const next = nextTemplateVersion(original, { ...original.payload, properties: [] })
    expect(next.payload.properties).toEqual([])
    expect(original.payload.properties.length).toBe(3)
  })
})

describe('DBS-076 and DBS-077 row templates and the picker', () => {
  it('applies values and gives body blocks fresh ids on every application', () => {
    const first = applyRowTemplate(rowTemplate(), mintFactory('a'))
    const second = applyRowTemplate(rowTemplate(), mintFactory('b'))
    expect(first.values).toEqual({ 'p-amount': 0 })
    expect(first.body[0]?.id).toBe('a-1')
    expect(second.body[0]?.id).toBe('b-1')
    expect(first.body[0]?.id).not.toBe(second.body[0]?.id)
    expect(first.body[0]?.text).toBe('Terms')
  })

  it('refreshes nested block ids too', () => {
    const nested = rowTemplate({
      body: [{ id: 'outer', type: 'toggle', children: [{ id: 'inner', type: 'paragraph' }] }],
    })
    const applied = applyRowTemplate(nested, mintFactory('n'))
    const children = applied.body[0]?.children as { id: string }[]
    expect(applied.body[0]?.id).toBe('n-1')
    expect(children[0]?.id).toBe('n-2')
  })

  it('marks one template default and clears the rest', () => {
    const templates = [rowTemplate({ id: 'a', isDefault: true }), rowTemplate({ id: 'b' })]
    const updated = setDefaultRowTemplate(templates, 'b')
    expect(updated.map((entry) => entry.isDefault)).toEqual([false, true])
  })

  it('picks per entry point: grid default, single, picker, blank, form, automation, import', () => {
    expect(
      newRowTemplateChoice(
        [rowTemplate({ id: 'a', isDefault: true }), rowTemplate({ id: 'b' })],
        'grid',
      ),
    ).toEqual({
      templateId: 'a',
      picker: false,
      reason: 'default',
    })
    expect(newRowTemplateChoice([rowTemplate({ id: 'a' })], 'grid')).toEqual({
      templateId: 'a',
      picker: false,
      reason: 'single',
    })
    expect(
      newRowTemplateChoice([rowTemplate({ id: 'a' }), rowTemplate({ id: 'b' })], 'grid'),
    ).toEqual({
      templateId: null,
      picker: true,
      reason: 'picker',
    })
    expect(newRowTemplateChoice([], 'grid')).toEqual({
      templateId: null,
      picker: false,
      reason: 'blank',
    })
    expect(newRowTemplateChoice([rowTemplate({ id: 'a', isDefault: true })], 'form')).toEqual({
      templateId: null,
      picker: false,
      reason: 'blank',
    })
    expect(newRowTemplateChoice([rowTemplate({ id: 'a' })], 'form', 'a').templateId).toBe('a')
    expect(newRowTemplateChoice([rowTemplate({ id: 'a' })], 'automation', 'a').reason).toBe(
      'automation',
    )
    expect(newRowTemplateChoice([rowTemplate({ id: 'a', isDefault: true })], 'import')).toEqual({
      templateId: null,
      picker: false,
      reason: 'import',
    })
  })
})

describe('DBS-079 applying templates', () => {
  it('adds missing properties and views and never retypes or deletes', () => {
    const payload: DatabaseTemplatePayload = {
      version: TEMPLATE_SCHEMA_VERSION,
      properties: [
        { id: 'p-amount', name: 'Amount', type: 'number', config: {}, position: 'b' },
        { id: 'p-due', name: 'Due', type: 'date', config: {}, position: 'c' },
        { id: 'p-notes', name: 'Notes', type: 'text', config: {}, position: 'd' },
      ],
      views: [
        { id: 'v-table', name: 'All', layout: 'table', config: {}, position: 'a' },
        { id: 'v-cal', name: 'Calendar', layout: 'calendar', config: {}, position: 'b' },
      ],
      automations: [],
      forms: [],
    }
    const applied = applyDatabaseTemplate(state, payload)
    expect(applied.report.added).toEqual(['Due', 'Notes', 'Calendar'])
    expect(applied.report.existing).toEqual(['Amount', 'All'])
    expect(applied.state.properties.map((property) => property.name)).toEqual([
      'Title',
      'Amount',
      'Course',
      'Due',
      'Notes',
    ])
    expect(applied.state.views.map((view) => view.layout)).toEqual(['table', 'board', 'calendar'])
  })

  it('reports a same-name different-type conflict instead of retyping', () => {
    const payload: DatabaseTemplatePayload = {
      version: TEMPLATE_SCHEMA_VERSION,
      properties: [{ id: 'p-amount', name: 'Amount', type: 'text', config: {}, position: 'b' }],
      views: [],
      automations: [],
      forms: [],
    }
    const applied = applyDatabaseTemplate(state, payload)
    expect(applied.report.conflicts).toEqual([
      { name: 'Amount', templateType: 'text', databaseType: 'number' },
    ])
    expect(applied.state.properties.find((property) => property.name === 'Amount')?.type).toBe(
      'number',
    )
  })

  it('fills empty properties only, unless the dialog asked to replace', () => {
    const template = rowTemplate({ values: { 'p-amount': 99, 'p-notes': 'from template' } })
    const filled = applyRowTemplateToRow(rows[0] as DatabaseRow, template)
    expect(filled.values['p-amount']).toBe(12.5)
    expect(filled.values['p-notes']).toBe('from template')
    expect(filled.kept).toEqual(['p-amount'])
    expect(filled.filled).toEqual(['p-notes'])
    const replaced = applyRowTemplateToRow(rows[0] as DatabaseRow, template, {
      replace: ['p-amount'],
    })
    expect(replaced.values['p-amount']).toBe(99)
  })

  it('writes an audit event with the add and skip lists', () => {
    const payload: DatabaseTemplatePayload = {
      version: TEMPLATE_SCHEMA_VERSION,
      properties: [{ id: 'p-due', name: 'Due', type: 'date', config: {}, position: 'c' }],
      views: [],
      automations: [],
      forms: [],
    }
    const event = templateAppliedEvent(
      'tpl-1',
      'user-1',
      'db-1',
      applyDatabaseTemplate(state, payload).report,
    )
    expect(event).toEqual({
      type: 'template.applied',
      templateId: 'tpl-1',
      applierId: 'user-1',
      databaseId: 'db-1',
      added: ['Due'],
      skipped: [],
    })
  })
})

describe('DBS-080 duplicating a database', () => {
  it('carries the shape and resets the instance state', () => {
    const result = duplicateDatabase(state)
    expect(result.carried).toEqual(
      expect.arrayContaining(['schema', 'views', 'rowTemplates', 'automations']),
    )
    expect(result.reset).toEqual(
      expect.arrayContaining(['permissions', 'locks', 'history', 'comments', 'rows']),
    )
    expect(result.state.title).toBe('Invoices (copy)')
    expect(result.state.rows).toEqual([])
    expect(result.state.properties.map((property) => property.name)).toEqual([
      'Title',
      'Amount',
      'Course',
    ])
  })

  it('carries rows when asked', () => {
    const result = duplicateDatabase(state, { includeRows: true })
    expect(result.state.rows.length).toBe(1)
    expect(result.carried).toContain('rows')
  })

  it('turns a two-way relation into one-way with a notice', () => {
    const result = duplicateDatabase(state)
    const course = result.state.properties.find((property) => property.name === 'Course')
    expect((course?.config as { twoWay?: boolean }).twoWay).toBe(false)
    expect(result.notices.map((notice) => notice.code)).toContain('two_way_relation')
  })

  it('keeps a self-relation two-way and notes disabled automations', () => {
    const selfState: DatabaseState = {
      ...state,
      properties: [
        ...properties,
        {
          id: 'p-parent',
          name: 'Parent',
          type: 'relation',
          config: { relationId: 'db-1', twoWay: true } as DatabaseProperty['config'],
          position: 'd',
          deletedAt: null,
        },
      ],
    }
    const result = duplicateDatabase(selfState)
    const parent = result.state.properties.find((property) => property.name === 'Parent')
    expect((parent?.config as { twoWay?: boolean }).twoWay).toBe(true)
    expect(result.notices.map((notice) => notice.code)).toContain('automation_disabled')
  })
})

describe('DBS-081 and DBS-083 gallery and permissions', () => {
  it('lists workspace templates newest first, then built-ins', () => {
    const older = template({ id: 'old', createdAt: 10 })
    const newer = template({ id: 'new', createdAt: 20 })
    const builtin = template({ id: 'builtin', createdAt: 0 })
    const entries = galleryEntries([older, newer], [builtin], { new: 3 })
    expect(entries.map((entry) => entry.template.id)).toEqual(['new', 'old', 'builtin'])
    expect(entries[0]?.applications).toBe(3)
  })

  it('lets the creator or an admin edit a template, nobody else', () => {
    const subject = template({ createdBy: 'user-1' })
    expect(canEditTemplate(subject, { id: 'user-1', role: 'member' })).toBe(true)
    expect(canEditTemplate(subject, { id: 'user-2', role: 'admin' })).toBe(true)
    expect(canEditTemplate(subject, { id: 'user-2', role: 'member' })).toBe(false)
    expect(canEditTemplate(subject, { id: 'user-3', role: 'guest' })).toBe(false)
  })

  it('a preview holds starter rows only, never source rows', () => {
    const payload = templatePayloadOf(state, { includeStarterRows: true })
    const preview = templatePreview(payload)
    expect(preview.rowCount).toBe(1)
    // The preview exposes a count, not the row itself.
    expect(Object.keys(preview)).toEqual(['view', 'propertyCount', 'rowCount'])
  })
})
