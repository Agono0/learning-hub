/**
 * Row page and row panel model (DBS-344 to DBS-353).
 *
 * The panel and the full page are the same content in two containers, so the
 * rules that decide what they show live here, once, and both surfaces read them.
 * Everything is a pure function of the row, the database and the caller's
 * permissions: the components own pixels, this module owns behaviour that a test
 * can pin.
 */
import { formulaTextOf } from './formula/deps'
import type { DatabaseProperty, DatabaseRow, DatabaseState } from './types'

export const PANEL = {
  /** Docked width in pixels (DBS-344 rule 1). */
  defaultWidth: 480,
  minWidth: 360,
  maxWidth: 720,
  /** Below this viewport width the panel becomes a full-screen sheet (rule 4). */
  sheetBreakpoint: 768,
  /** How many properties may pin into the row page header (DBS-346 rule 1). */
  maxPinned: 4,
} as const

export type PanelPlacement = 'inline-end' | 'sheet'

/** The panel docks inline-end: right in LTR, left in RTL (DBS-344 rule 1). */
export function panelPlacement(direction: 'ltr' | 'rtl', viewportWidth: number): PanelPlacement {
  if (viewportWidth < PANEL.sheetBreakpoint) return 'sheet'
  return 'inline-end'
}

/** Resize is clamped, never unbounded, and the remembered width is per user (rule 1). */
export function clampPanelWidth(width: number): number {
  if (!Number.isFinite(width)) return PANEL.defaultWidth
  return Math.min(PANEL.maxWidth, Math.max(PANEL.minWidth, Math.round(width)))
}

/** A remembered width from storage, falling back to the default when unusable. */
export function rememberedPanelWidth(stored: number | null | undefined): number {
  if (typeof stored !== 'number') return PANEL.defaultWidth
  return clampPanelWidth(stored)
}

export type RowPanelTab = 'properties' | 'activity'

/** The panel's tabs, in order (DBS-344, DBS-350). */
export const ROW_PANEL_TABS: readonly RowPanelTab[] = ['properties', 'activity']

export interface PropertySectionItem {
  property: DatabaseProperty
  /** Computed properties render read-only with their value (DBS-345 rule 3). */
  readOnly: boolean
  /** Why it is read-only, for the tooltip (rule 3). */
  source: 'formula' | 'rollup' | 'stamp' | null
  /** True when the row has no value for it (rule 1: still shown). */
  empty: boolean
  /** True when the property carries a description, so the row shows its info icon (rule 2). */
  described: boolean
}

function isEmptyValue(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  )
}

function computedSource(property: DatabaseProperty): PropertySectionItem['source'] {
  if (property.type === 'formula' || formulaTextOf(property) !== null) return 'formula'
  if (property.type === 'rollup') return 'rollup'
  if (property.type === 'created_time' || property.type === 'edited_time') return 'stamp'
  return null
}

/**
 * The property section, in database order (DBS-345 rules 1 to 3, DBS-293 rule 2).
 * Empty properties show here even when the grid hides the column: a hidden
 * column is a view decision, and the row page is not a view.
 */
export function propertySection(
  state: Pick<DatabaseState, 'properties'>,
  row: DatabaseRow,
  options: { computed?: (propertyId: string) => unknown } = {},
): PropertySectionItem[] {
  return state.properties
    .filter((property) => property.deletedAt === null)
    .map((property) => {
      const source = computedSource(property)
      const stored =
        property.type === 'title'
          ? row.title
          : property.type === 'created_time'
            ? row.createdAt
            : property.type === 'edited_time'
              ? row.updatedAt
              : row.values[property.id]
      // A computed property has no stored value. Its empty state is only known
      // when the caller passes the computed table; without it the section does
      // not claim the cell is empty.
      // Only a formula or a rollup needs the computed table; a stamp always has a value.
      const needsComputed = source === 'formula' || source === 'rollup'
      const computed = needsComputed ? options.computed?.(property.id) : undefined
      const value = needsComputed && options.computed ? computed : stored
      const empty =
        property.type === 'title'
          ? row.title.trim() === ''
          : needsComputed && !options.computed
            ? false
            : isEmptyValue(value)
      return {
        property,
        readOnly: source !== null,
        source,
        empty,
        described: Boolean((property.config as { description?: string } | undefined)?.description),
      }
    })
}

export interface PropertySummary {
  total: number
  empty: number
  /** The one-line summary the collapsed section shows, e.g. "7 properties, 3 empty" (DBS-347 rule 2). */
  text: { properties: number; empty: number }
}

/** Counts for the collapsed property section (DBS-347 rule 2). */
export function propertySummary(
  state: Pick<DatabaseState, 'properties'>,
  row: DatabaseRow,
  options: { computed?: (propertyId: string) => unknown } = {},
): PropertySummary {
  const items = propertySection(state, row, options)
  const empty = items.filter((item) => item.empty).length
  return { total: items.length, empty, text: { properties: items.length, empty } }
}

/**
 * Properties pinned under the row page title (DBS-346). Pinning is per database
 * (rule 2) and capped at four (rule 1); a pinned property stays in the section
 * as well, because the header is a lens, not a move.
 */
export function headerPinnedProperties(
  state: Pick<DatabaseState, 'properties'>,
  pinnedIds: readonly string[],
): DatabaseProperty[] {
  const byId = new Map(state.properties.map((property) => [property.id, property]))
  const out: DatabaseProperty[] = []
  for (const id of pinnedIds) {
    const property = byId.get(id)
    if (!property || property.deletedAt !== null) continue
    if (out.some((candidate) => candidate.id === property.id)) continue
    out.push(property)
    if (out.length === PANEL.maxPinned) break
  }
  return out
}

/** A pinned relation or people property renders as chips; anything else renders compact (DBS-346 rule 3). */
export function pinnedRender(property: DatabaseProperty): 'chips' | 'compact' {
  return property.type === 'relation' || property.type === 'multi_select' ? 'chips' : 'compact'
}

export interface RowNavigation {
  index: number
  previousId: string | null
  nextId: string | null
  /** The order navigation follows: the view's order as it was when the panel opened (DBS-348 rule 1). */
  order: string[]
}

/**
 * Previous and next inside the snapshot order (DBS-348). The order is passed in
 * rather than recomputed, so a live re-sort cannot yank the navigation target
 * (rule 1). Rows deleted during the session are skipped (rule 5) and the ends do
 * not wrap (rule 3).
 */
export function rowNavigation(
  order: readonly string[],
  currentId: string,
  isAvailable: (rowId: string) => boolean = () => true,
): RowNavigation {
  const live = order.filter((id) => isAvailable(id))
  const index = live.indexOf(currentId)
  if (index === -1) return { index: -1, previousId: null, nextId: null, order: live }
  return {
    index,
    previousId: index > 0 ? (live[index - 1] as string) : null,
    nextId: index < live.length - 1 ? (live[index + 1] as string) : null,
    order: live,
  }
}

/** `Alt+ArrowUp` and `Alt+ArrowDown` move through the snapshot order (DBS-348 rule 2). */
export function navigationShortcut(key: string, altKey: boolean): 'previous' | 'next' | null {
  if (!altKey) return null
  if (key === 'ArrowUp') return 'previous'
  if (key === 'ArrowDown') return 'next'
  return null
}

export interface RowHistoryEntry {
  id: string
  at: number
  actorId: string
  actorName: string
  kind: 'history'
  propertyName?: string
  before?: string
  after?: string
}

export interface RowCommentEntry {
  id: string
  at: number
  actorId: string
  actorName: string
  kind: 'comment'
  text: string
}

export type RowActivityEntry = RowHistoryEntry | RowCommentEntry

export type ActivityFilter = 'all' | 'comments' | 'history'

export const ACTIVITY_PAGE_SIZE = 50

export interface ActivityPage {
  entries: RowActivityEntry[]
  /** True when more entries exist beyond this page (DBS-350 rule 3). */
  hasMore: boolean
}

/**
 * The activity tab merges history and comments into one reverse-chronological
 * list, newest first, paginated at fifty (DBS-350 rules 1 to 4). Ties keep
 * comments first, so a comment on a change reads as the reaction to it.
 */
export function rowActivity(
  history: readonly RowHistoryEntry[],
  comments: readonly RowCommentEntry[],
  options: { filter?: ActivityFilter; limit?: number } = {},
): ActivityPage {
  const filter = options.filter ?? 'all'
  const limit = Math.max(1, options.limit ?? ACTIVITY_PAGE_SIZE)
  const merged: RowActivityEntry[] = [
    ...(filter === 'comments' ? [] : history),
    ...(filter === 'history' ? [] : comments),
  ]
  merged.sort((a, b) => {
    if (a.at !== b.at) return b.at - a.at
    if (a.kind === b.kind) return a.id < b.id ? 1 : -1
    return a.kind === 'comment' ? -1 : 1
  })
  return { entries: merged.slice(0, limit), hasMore: merged.length > limit }
}

export interface BacklinkEntry {
  id: string
  sourceId: string
  label: string
  /** Context shown under the entry, e.g. the property it links through. */
  context: string
  /** True when the requester cannot read the source; it is counted, not shown (DBS-351 rule 3). */
  unreadable: boolean
}

export interface RowBacklinks {
  /** Rows of other databases linking here through a relation (DBS-261 pairing). */
  relations: BacklinkEntry[]
  /** Page and block mentions (BLK-310). */
  mentions: BacklinkEntry[]
  unreadable: number
  /** The section collapses when it has nothing to show (DBS-351 rule 4). */
  empty: boolean
}

/** The two backlink groups, with unreadable sources counted rather than listed (DBS-351). */
export function rowBacklinks(
  relations: readonly BacklinkEntry[],
  mentions: readonly BacklinkEntry[],
): RowBacklinks {
  const readable = (entry: BacklinkEntry) => !entry.unreadable
  const visibleRelations = relations.filter(readable)
  const visibleMentions = mentions.filter(readable)
  const unreadable =
    relations.length + mentions.length - visibleRelations.length - visibleMentions.length
  return {
    relations: visibleRelations,
    mentions: visibleMentions,
    unreadable,
    empty: visibleRelations.length === 0 && visibleMentions.length === 0,
  }
}

export type RowMenuAction = 'open_as_page' | 'duplicate' | 'apply_template' | 'copy_link' | 'delete'

export interface RowMenuContext {
  canEdit: boolean
  locked: boolean
  canDelete: boolean
  hasTemplates: boolean
}

/**
 * The row action menu (DBS-352). The same list serves grid, panel and page
 * (rule 2); items hide rather than disable when the caller may not use them
 * (rule 4), and "move to another database" is not offered because schemas differ
 * (rule 1, recorded decision).
 */
export function rowMenuActions(context: RowMenuContext): RowMenuAction[] {
  const actions: RowMenuAction[] = ['open_as_page', 'copy_link']
  if (context.canEdit && !context.locked) actions.push('duplicate')
  if (context.canEdit && !context.locked && context.hasTemplates) actions.push('apply_template')
  if (context.canDelete && !context.locked) actions.push('delete')
  return actions
}

/** The row's stable URL: the database's URL plus `?row=<rowId>` (DBS-353 rule 1). */
export function rowUrl(databaseUrl: string, rowId: string): string {
  const base = databaseUrl.split('#')[0] as string
  const [path, query] = base.split('?') as [string, string | undefined]
  const params = new URLSearchParams(query ?? '')
  params.set('row', rowId)
  return `${path}?${params.toString()}`
}

/** Reads the row id out of a row URL, or null when the URL names no row. */
export function parseRowUrl(url: string): string | null {
  const query = url.split('#')[0]?.split('?')[1]
  if (!query) return null
  const value = new URLSearchParams(query).get('row')
  return value && value.trim() ? value : null
}

export type RowOpenMode = 'page' | 'panel'

/**
 * How a row URL opens: cold, it renders the row page; from inside a view it
 * renders the panel over that view (DBS-353 rule 2).
 */
export function rowOpenMode(context: { fromView: boolean }): RowOpenMode {
  return context.fromView ? 'panel' : 'page'
}

export type RowUrlState =
  { kind: 'live' } | { kind: 'trashed'; restorable: true } | { kind: 'gone' }

/** What a row URL shows for a row that is missing from the live set (DBS-353 rule 5). */
export function rowUrlState(row: { deletedAt: number | null } | null | undefined): RowUrlState {
  if (!row) return { kind: 'gone' }
  if (row.deletedAt !== null && row.deletedAt !== undefined)
    return { kind: 'trashed', restorable: true }
  return { kind: 'live' }
}
