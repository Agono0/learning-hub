/**
 * A database published through a site (spec 14.4 SIT-003).
 *
 * The shape of the rule: one view per database, the columns the owner ticked, and nothing else.
 * The view's filters and sorts decide which rows are visible before any column rule runs, so a
 * row the view hides is never counted, searched or sent (rule 2 and rule 10). An unticked column
 * is absent from the payload, not hidden in the page (rule 3). Search matches published columns
 * only (rule 9).
 *
 * Cells publish as display text: a select publishes its label, a formula its computed value
 * (rule 7). The column types this model has today are the ones in `PROPERTY_TYPES`; when
 * relation, person, file and rollup columns land, this serializer is the one place that extends,
 * and the safe default until then is text only, never a raw id.
 */
import {
  cellText,
  computeFormulaTable,
  formulaCellText,
  queryDatabase,
  DATABASE_LIMITS,
  type DatabaseRow,
  type DatabaseState,
  type DatabaseView,
} from '../databases/index'
import { SiteError } from './errors'

export const SITE_DATABASE_LIMITS = {
  /** The most rows one published view ever serves (rule 8, `proposal`). */
  maxRows: 5000,
  /** Rows per page of the public table. A larger published view is paginated (rule 8). */
  pageSize: 100,
  /** Ticked columns per database, the same ceiling the database itself uses. */
  columns: DATABASE_LIMITS.properties,
} as const

/** The owner's choice for one published database: the view, the ticked columns, the row cap. */
export interface SiteDatabaseConfig {
  databaseId: string
  viewId: string
  columns: readonly string[]
  maxRows?: number
}

/** One column of the public table: id, header and the type the renderer needs. */
export interface PublishedColumn {
  id: string
  name: string
  type: string
}

export interface PublishedTable {
  viewId: string
  viewName: string
  columns: PublishedColumn[]
  /** Display text per ticked column, in column order. No other cell data leaves the server. */
  rows: string[][]
  /** Visible rows matching the search, capped at the row limit. Never a hidden-row count. */
  total: number
  offset: number
  nextOffset: number | null
  /** The cap that applied, so the page (and the print view) can state it (rule 8). */
  maxRows: number
  /** The view had more visible rows than the cap; the page says the limit, not the true count. */
  capped: boolean
}

/**
 * The warnings the publish sheet can carry, one per `l7.sites.databases.warning.*` sentence. The
 * sheet builds its key as `l7.sites.databases.warning.${code}`, so each member here is also the
 * last segment of a sentence that has to exist in both locales. This is the producer's own set:
 * `apps/web/tests/code-set-catalog-parity.test.ts` holds it against the browser's copy of the list
 * and against the catalogs (#6386, #6132).
 */
export const SITE_DATABASE_WARNING_CODES = ['view', 'column', 'empty'] as const

export type SiteDatabaseWarningCode = (typeof SITE_DATABASE_WARNING_CODES)[number]

/** What the publish sheet warns about before the table is published. */
export interface SiteDatabaseWarning {
  code: SiteDatabaseWarningCode
  /** The offending id when there is one (a ticked column that is not in the database). */
  detail?: string
}

function publishView(state: DatabaseState, viewId: string): DatabaseView {
  const view = state.views.find((v) => v.id === viewId)
  if (!view) throw new SiteError('not_found', 'That view is not part of this database')
  return view
}

/**
 * The ticked columns that exist, in the database's own order, plus the ticked ids that name
 * nothing. The title is a column like any other: unticked, it does not publish (rule 3).
 */
export function publishedColumns(
  state: DatabaseState,
  ticked: readonly string[],
): { columns: DatabaseState['properties']; missing: string[] } {
  const tickedSet = new Set(ticked)
  const live = state.properties.filter((p) => p.deletedAt === null)
  const liveIds = new Set(live.map((p) => p.id))
  const columns = live
    .filter((p) => tickedSet.has(p.id))
    .sort((a, b) => (a.position < b.position ? -1 : a.position > b.position ? 1 : 0))
  const missing = ticked.filter((id) => !liveIds.has(id))
  return { columns, missing }
}

/**
 * Validate a publish choice. Refusals: a view that is not in the database, no ticked columns
 * (a table with no columns publishes nothing, so the sheet refuses it), a ticked column that is
 * not in the database, and a row cap outside 1..{@link SITE_DATABASE_LIMITS.maxRows}.
 */
export function assertPublishableDatabase(state: DatabaseState, config: SiteDatabaseConfig): void {
  publishView(state, config.viewId)
  if (config.columns.length === 0)
    throw new SiteError('invalid', 'Tick at least one column to publish')
  if (config.columns.length > SITE_DATABASE_LIMITS.columns)
    throw new SiteError('limit', 'Too many columns ticked')
  const { missing } = publishedColumns(state, config.columns)
  if (missing.length > 0)
    throw new SiteError('invalid', 'A ticked column is not part of this database')
  const maxRows = config.maxRows ?? SITE_DATABASE_LIMITS.maxRows
  if (!Number.isSafeInteger(maxRows) || maxRows < 1 || maxRows > SITE_DATABASE_LIMITS.maxRows)
    throw new SiteError(
      'invalid',
      `A published view serves at most ${SITE_DATABASE_LIMITS.maxRows} rows`,
    )
}

/** Warnings the publish sheet lists. A missing view or column is listed, never silently fixed. */
export function siteDatabaseWarnings(
  state: DatabaseState,
  config: SiteDatabaseConfig,
): SiteDatabaseWarning[] {
  const out: SiteDatabaseWarning[] = []
  if (!state.views.some((v) => v.id === config.viewId)) out.push({ code: 'view' })
  const { columns, missing } = publishedColumns(state, config.columns)
  for (const id of missing) out.push({ code: 'column', detail: id })
  if (columns.length === 0) out.push({ code: 'empty' })
  return out
}

/**
 * The rows a visitor may see: the view's filter and sort applied, then the visitor's search
 * over published columns only. Windows the base query so a large view stays within the base
 * query's own page cap, and stops as soon as the row cap is settled.
 */
function visibleRows(
  state: DatabaseState,
  view: DatabaseView,
  columns: DatabaseState['properties'],
  search: string | undefined,
  locale: string,
  cap: number,
): { rows: DatabaseRow[]; capped: boolean } {
  const needle = search?.normalize('NFC').toLocaleLowerCase(locale)
  const out: DatabaseRow[] = []
  let capped = false
  let offset = 0
  const step = DATABASE_LIMITS.queryLimit
  for (;;) {
    const window = queryDatabase(state, view, { locale, offset, limit: step })
    for (const row of window.rows) {
      if (
        needle === undefined ||
        columns.some((p) =>
          cellText(row, p, locale).normalize('NFC').toLocaleLowerCase(locale).includes(needle),
        )
      ) {
        if (out.length < cap) out.push(row)
        else {
          capped = true
          break
        }
      }
    }
    if (capped || window.nextOffset === null) break
    offset = window.nextOffset
  }
  return { rows: out, capped }
}

/**
 * The public table for one published database. `offset` paginates inside the published rows;
 * `search` narrows them (play and edit modes only — the route decides, this module only filters).
 */
export function buildPublishedTable(
  state: DatabaseState,
  config: SiteDatabaseConfig,
  opts: { offset?: number; limit?: number; search?: string; locale?: string; now?: number } = {},
): PublishedTable {
  assertPublishableDatabase(state, config)
  const view = publishView(state, config.viewId)
  const locale = opts.locale ?? 'en'
  const maxRows = config.maxRows ?? SITE_DATABASE_LIMITS.maxRows
  const { columns } = publishedColumns(state, config.columns)
  const offset = opts.offset ?? 0
  if (!Number.isSafeInteger(offset) || offset < 0)
    throw new SiteError('invalid', 'Offset must be a nonnegative integer')
  const limit = Math.min(opts.limit ?? SITE_DATABASE_LIMITS.pageSize, SITE_DATABASE_LIMITS.maxRows)
  if (!Number.isSafeInteger(limit) || limit < 1)
    throw new SiteError('invalid', 'Limit must be a positive integer')

  // One extra row settles whether the cap cut anything, without counting the whole view.
  const { rows, capped } = visibleRows(state, view, columns, opts.search, locale, maxRows + 1)
  const published = rows.slice(0, maxRows)
  const total = published.length
  const window = published.slice(offset, offset + limit)

  const formulas = computeFormulaTable(state, window, { now: opts.now, locale })
  const body = window.map((row) =>
    columns.map((p) =>
      p.type === 'formula'
        ? formulaCellText(formulas.get(row.id)?.[p.id])
        : cellText(row, p, locale),
    ),
  )
  return {
    viewId: view.id,
    viewName: view.name,
    columns: columns.map((p) => ({ id: p.id, name: p.name, type: p.type })),
    rows: body,
    total,
    offset,
    nextOffset: offset + limit < total ? offset + limit : null,
    maxRows,
    capped,
  }
}
