/**
 * DBS-172 JSON export and import, and DBS-308 Trello board import.
 *
 * Both import paths end in the same plain document (`TransferDoc`) and the same
 * planner, so the database repository has one place that writes rows. Nothing
 * here touches storage: it parses, validates and plans.
 *
 * Decisions (documented in the PR):
 * - Every import mints fresh ids for the database, properties, views and rows.
 *   The spec allows keeping ids when they do not collide, but a fresh id for
 *   everything gives one consistent mapping for views, filters, sorts and
 *   group-by with no collision check at all. Select option ids stay as they
 *   are because they are scoped to their property.
 * - Properties the target cannot hold (a type outside PROPERTY_TYPES) are
 *   refused, not guessed.
 * - A view reference to a property that is not in the file is dropped and
 *   reported as a warning; the rest of the view survives.
 * - Row page bodies travel inline as `body` (the row page's stored blocks,
 *   without deleted blocks), as DBS-172 rule 5 asks. `body` is optional, so a
 *   file without it (older export, Trello) imports fine and version stays 1.
 *   Bodies are re-parsed through the block registry on import (db layer).
 */
import { between } from '../blocks/order'
import { defaultViewConfig } from './views'
import {
  DATABASE_LIMITS,
  PROPERTY_TYPES,
  type CellValue,
  type DatabaseProperty,
  type DatabaseState,
  type DatabaseView,
  type Filter,
  type PropertyConfig,
  type ViewConfig,
} from './types'
import { dbAssert } from './validation'

export const TRANSFER_FORMAT = 'learning-hub-db'
export const TRANSFER_VERSION = 1
/** Largest file the importer reads, in characters. Matches the CSV source cap order of magnitude. */
export const MAX_TRANSFER_CHARS = 4 * 1024 * 1024

export interface TransferProperty {
  id: string
  name: string
  type: DatabaseProperty['type']
  config: PropertyConfig
}
export interface TransferView {
  name: string
  layout: DatabaseView['layout']
  config: ViewConfig
}
/** Most blocks one row body may carry; larger bodies are refused, not truncated. */
export const MAX_BODY_BLOCKS = 5000

export interface TransferRow {
  title: string
  values: Record<string, CellValue>
  /** The row page's blocks as stored, in order. Omitted when the page is empty. */
  body?: Record<string, unknown>[]
}
export interface TransferDoc {
  format: typeof TRANSFER_FORMAT
  version: typeof TRANSFER_VERSION
  title: string
  properties: TransferProperty[]
  views: TransferView[]
  rows: TransferRow[]
}

/** Sorted-key JSON so two exports of the same data are byte-equal. */
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical)
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => [k, canonical(v)]),
    )
  return value
}

/** The full-fidelity export: live properties, views and rows only. Computed time columns export no values. */
export function exportDatabaseJson(
  state: DatabaseState,
  /** Stored blocks by row page id. Deleted blocks are left out here. */
  bodies: ReadonlyMap<string, readonly unknown[]> = new Map(),
): string {
  const live = state.properties.filter((p) => p.deletedAt === null)
  const liveIds = new Set(live.map((p) => p.id))
  const computed = new Set(
    live
      .filter((p) => p.type === 'created_time' || p.type === 'edited_time' || p.type === 'formula')
      .map((p) => p.id),
  )
  const doc: TransferDoc = {
    format: TRANSFER_FORMAT,
    version: TRANSFER_VERSION,
    title: state.title,
    properties: [...live]
      .sort((a, b) => (a.position < b.position ? -1 : 1))
      .map((p) => ({ id: p.id, name: p.name, type: p.type, config: p.config })),
    views: [...state.views]
      .sort((a, b) => (a.position < b.position ? -1 : 1))
      .map((v) => ({ name: v.name, layout: v.layout, config: v.config })),
    rows: [...state.rows]
      .filter((r) => r.deletedAt === null)
      .sort((a, b) => (a.position < b.position ? -1 : 1))
      .map((r) => {
        const body = (bodies.get(r.pageId) ?? []).filter(
          (b) => isObject(b) && (b.deletedAt === null || b.deletedAt === undefined),
        ) as Record<string, unknown>[]
        return {
          title: r.title,
          values: Object.fromEntries(
            Object.entries(r.values).filter(
              ([id, v]) => liveIds.has(id) && !computed.has(id) && v !== null,
            ),
          ),
          ...(body.length ? { body } : {}),
        }
      }),
  }
  return JSON.stringify(canonical(doc), null, 2) + '\n'
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

function parseJson(text: string): unknown {
  dbAssert(text.length <= MAX_TRANSFER_CHARS, 'too_large', 'The file is too large to import')
  try {
    return JSON.parse(text)
  } catch {
    dbAssert(false, 'invalid_json', 'The file is not valid JSON')
  }
}

/** Parse and validate a `learning-hub-db` file. Unknown versions are refused with a clear message. */
export function parseDatabaseJson(text: string): TransferDoc {
  const raw = parseJson(text)
  dbAssert(
    isObject(raw) && raw.format === TRANSFER_FORMAT,
    'unsupported_format',
    'This is not a Learning Hub database file',
  )
  dbAssert(
    raw.version === TRANSFER_VERSION,
    'unsupported_version',
    `Database file version ${String(raw.version)} is not supported; this app reads version ${TRANSFER_VERSION}`,
  )
  dbAssert(
    typeof raw.title === 'string' && raw.title.trim() !== '',
    'invalid_file',
    'The file has no title',
  )
  dbAssert(
    Array.isArray(raw.properties) && raw.properties.length >= 1,
    'invalid_file',
    'The file has no properties',
  )
  dbAssert(
    raw.properties.length <= DATABASE_LIMITS.properties,
    'too_many_properties',
    'Too many properties',
  )
  dbAssert(
    Array.isArray(raw.rows) && raw.rows.length <= DATABASE_LIMITS.rows,
    'invalid_file',
    'The rows are missing or too many',
  )
  dbAssert(Array.isArray(raw.views ?? []), 'invalid_file', 'The views are malformed')
  const ids = new Set<string>()
  for (const p of raw.properties) {
    dbAssert(
      isObject(p) && typeof p.id === 'string' && typeof p.name === 'string',
      'invalid_file',
      'A property is malformed',
    )
    dbAssert(!ids.has(p.id), 'invalid_file', 'Two properties share an id')
    ids.add(p.id)
    dbAssert(
      (PROPERTY_TYPES as readonly string[]).includes(p.type as string),
      'unsupported_property',
      `Property "${p.name}" has an unsupported type`,
    )
    dbAssert(isObject(p.config ?? {}), 'invalid_file', 'A property config is malformed')
  }
  dbAssert(
    raw.properties.filter((p) => (p as { type: string }).type === 'title').length === 1,
    'invalid_file',
    'The file must have exactly one title property',
  )
  for (const r of raw.rows) {
    dbAssert(
      isObject(r) && typeof r.title === 'string' && isObject(r.values ?? {}),
      'invalid_file',
      'A row is malformed',
    )
  }
  return {
    format: TRANSFER_FORMAT,
    version: TRANSFER_VERSION,
    title: raw.title.trim(),
    properties: (raw.properties as Record<string, unknown>[]).map((p) => ({
      id: p.id as string,
      name: p.name as string,
      type: p.type as TransferProperty['type'],
      config: (p.config ?? {}) as PropertyConfig,
    })),
    views: ((raw.views as Record<string, unknown>[] | undefined) ?? []).map((v) => ({
      name: String(v.name ?? 'View'),
      layout: v.layout === 'board' ? 'board' : 'table',
      config: v.config as ViewConfig,
    })),
    rows: (raw.rows as Record<string, unknown>[]).map((r) => {
      const body = r.body
      dbAssert(
        body === undefined ||
          (Array.isArray(body) && body.length <= MAX_BODY_BLOCKS && body.every(isObject)),
        'invalid_file',
        `A row body is malformed or has more than ${MAX_BODY_BLOCKS} blocks`,
      )
      return {
        title: r.title as string,
        values: (r.values ?? {}) as Record<string, CellValue>,
        ...(body && body.length ? { body: body as Record<string, unknown>[] } : {}),
      }
    }),
  }
}

export interface TransferPlan {
  title: string
  properties: DatabaseProperty[]
  views: DatabaseView[]
  rows: TransferRow[]
  /** Properties the file referenced that were not in it, and similar repairs. */
  warnings: string[]
}

function remapFilter(f: Filter, map: Map<string, string>, warnings: string[]): Filter | null {
  if ('items' in f) {
    const items = f.items
      .map((i) => remapFilter(i, map, warnings))
      .filter((i): i is Filter => i !== null)
    return { op: f.op, items }
  }
  const to = map.get(f.propertyId)
  if (!to) {
    warnings.push('A view filter pointed at a property that is not in the file and was dropped')
    return null
  }
  return { ...f, propertyId: to }
}

/** Turn a validated document into fresh-id entities ready to store. */
export function planTransfer(doc: TransferDoc, newId: () => string): TransferPlan {
  const warnings: string[] = []
  const map = new Map<string, string>()
  let last: string | null = null
  const properties: DatabaseProperty[] = doc.properties.map((p) => {
    const id = newId()
    map.set(p.id, id)
    last = between(last, null)
    return { id, name: p.name, type: p.type, config: p.config, position: last, deletedAt: null }
  })
  const titleId = properties.find((p) => p.type === 'title')!.id
  const rows: TransferRow[] = doc.rows.map((r) => {
    const values: Record<string, CellValue> = {}
    for (const [oldId, v] of Object.entries(r.values)) {
      const to = map.get(oldId)
      if (to && to !== titleId && v !== null) values[to] = v
    }
    return { title: r.title, values, ...(r.body ? { body: r.body } : {}) }
  })
  const sourceViews = doc.views.length
    ? doc.views
    : [{ name: 'Table', layout: 'table' as const, config: defaultViewConfig([]) }]
  let viewPos: string | null = null
  const views: DatabaseView[] = sourceViews.map((v) => {
    viewPos = between(viewPos, null)
    const c = v.config ?? defaultViewConfig([])
    const visible = (c.visiblePropertyIds ?? [])
      .map((i) => map.get(i))
      .filter((i): i is string => !!i)
    const groupBy = c.groupBy ? (map.get(c.groupBy) ?? null) : null
    if (c.groupBy && !groupBy)
      warnings.push(`View "${v.name}" grouped by a missing property; grouping removed`)
    const config: ViewConfig = {
      version: 1,
      visiblePropertyIds: visible.length ? visible : properties.map((p) => p.id),
      filter: (remapFilter(
        c.filter ?? { op: 'and', items: [] },
        map,
        warnings,
      ) as ViewConfig['filter']) ?? {
        op: 'and',
        items: [],
      },
      sorts: (c.sorts ?? []).flatMap((s) => {
        const to = map.get(s.propertyId)
        if (!to) {
          warnings.push(`View "${v.name}" sorted by a missing property; that sort was dropped`)
          return []
        }
        return [{ propertyId: to, direction: s.direction }]
      }),
      groupBy,
      showNewProperties: c.showNewProperties ?? true,
    }
    return { id: newId(), name: v.name, layout: v.layout, position: viewPos, config }
  })
  return { title: doc.title, properties, views, rows, warnings: [...new Set(warnings)] }
}

// ---------------------------------------------------------------------------
// DBS-308 Trello JSON import
// ---------------------------------------------------------------------------

const TRELLO_COLORS: Record<string, string> = {
  green: 'green',
  yellow: 'orange',
  orange: 'orange',
  red: 'orange',
  purple: 'purple',
  blue: 'blue',
  sky: 'blue',
  lime: 'green',
  pink: 'purple',
  black: 'gray',
}

/**
 * A Trello board export (Menu, Print and export, JSON) as a database: one row
 * per open card with its list, labels, due date, done flag and description.
 * Archived lists and cards are skipped and counted in `warnings`. The board
 * view groups by list so the import reads like the board it came from.
 */
export function parseTrelloBoard(text: string, newId: () => string): TransferDoc {
  const raw = parseJson(text)
  dbAssert(
    isObject(raw) && Array.isArray(raw.lists) && Array.isArray(raw.cards),
    'unsupported_format',
    'This does not look like a Trello board export',
  )
  const lists = (raw.lists as Record<string, unknown>[]).filter((l) => l.closed !== true)
  const listOptions = lists.map((l) => ({
    id: newId(),
    label: String(l.name ?? 'List').slice(0, 200) || 'List',
    color: 'gray',
  }))
  const listById = new Map(lists.map((l, i) => [String(l.id), listOptions[i]]))
  const labelOptions = new Map<string, { id: string; label: string; color: string }>()
  const cards = (raw.cards as Record<string, unknown>[]).filter(
    (c) => c.closed !== true && listById.has(String(c.idList)),
  )
  dbAssert(cards.length <= DATABASE_LIMITS.rows, 'too_large', 'Too many cards to import')
  const [pName, pList, pLabels, pDue, pDone, pDesc] = [
    newId(),
    newId(),
    newId(),
    newId(),
    newId(),
    newId(),
  ]
  const rows: TransferRow[] = cards.map((c) => {
    const values: Record<string, CellValue> = { [pList]: listById.get(String(c.idList))!.id }
    const labels = Array.isArray(c.labels) ? (c.labels as Record<string, unknown>[]) : []
    const ids: string[] = []
    for (const l of labels) {
      const label = String(l.name || l.color || '').slice(0, 200)
      if (!label) continue
      let o = labelOptions.get(label)
      if (!o) {
        o = { id: newId(), label, color: TRELLO_COLORS[String(l.color)] ?? 'gray' }
        labelOptions.set(label, o)
      }
      if (!ids.includes(o.id)) ids.push(o.id)
    }
    if (ids.length) values[pLabels] = ids
    if (typeof c.due === 'string' && c.due) values[pDue] = { start: c.due, hasTime: true }
    if (c.dueComplete === true) values[pDone] = true
    if (typeof c.desc === 'string' && c.desc)
      values[pDesc] = c.desc.slice(0, DATABASE_LIMITS.textBytes)
    return { title: String(c.name ?? '').trim() || 'Untitled card', values }
  })
  const properties: TransferProperty[] = [
    { id: pName, name: 'Name', type: 'title', config: {} },
    { id: pList, name: 'List', type: 'select', config: { options: listOptions } },
    {
      id: pLabels,
      name: 'Labels',
      type: 'multi_select',
      config: { options: [...labelOptions.values()] },
    },
    { id: pDue, name: 'Due', type: 'date', config: {} },
    { id: pDone, name: 'Done', type: 'checkbox', config: {} },
    { id: pDesc, name: 'Description', type: 'text', config: {} },
  ]
  const all = properties.map((p) => p.id)
  return {
    format: TRANSFER_FORMAT,
    version: TRANSFER_VERSION,
    title:
      String(raw.name ?? 'Trello board')
        .trim()
        .slice(0, 200) || 'Trello board',
    properties,
    views: [
      { name: 'Board', layout: 'board', config: { ...defaultViewConfig(all), groupBy: pList } },
      { name: 'Table', layout: 'table', config: defaultViewConfig(all) },
    ],
    rows,
  }
}
