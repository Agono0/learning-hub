import type {
  DatabaseState,
  DatabaseView,
  ViewConfig,
  TablePresentation,
  ListPresentation,
  GalleryPresentation,
  FeedPresentation,
  FormPresentation,
} from './types'
import { activeProperty, dbAssert } from './validation'
export type {
  TablePresentation,
  ListPresentation,
  GalleryPresentation,
  FeedPresentation,
  FormPresentation,
} from './types'
export function defaultTablePresentation(): TablePresentation {
  return { columnWidths: {}, pinnedPropertyIds: [], rowHeight: 'default', wrapCells: false }
}
export function defaultListPresentation(state: DatabaseState): ListPresentation {
  return {
    showPropertyIds: state.properties
      .filter((p) => p.deletedAt === null && p.type !== 'title')
      .slice(0, 2)
      .map((p) => p.id),
    density: 'default',
  }
}
/** Gallery defaults: no cover property, medium cards, two inline properties (DBS-043). */
export function defaultGalleryPresentation(state: DatabaseState): GalleryPresentation {
  return {
    coverPropertyId: null,
    fit: 'cover',
    size: 'medium',
    showPropertyIds: state.properties
      .filter((p) => p.deletedAt === null && p.type !== 'title')
      .slice(0, 2)
      .map((p) => p.id),
  }
}

/** Feed defaults: the first date property, newest first (DBS-047). */
export function defaultFeedPresentation(state: DatabaseState): FeedPresentation {
  const date = state.properties.find((p) => p.deletedAt === null && p.type === 'date')
  return {
    datePropertyId: date?.id ?? null,
    showPropertyIds: [],
    order: 'newest',
  }
}

/** Form defaults: every writable property, title required, nothing public (DBS-048). */
export function defaultFormPresentation(state: DatabaseState): FormPresentation {
  const fields = state.properties.filter(
    (p) =>
      p.deletedAt === null &&
      !['formula', 'rollup', 'created_time', 'edited_time'].includes(p.type),
  )
  const title = fields.find((p) => p.type === 'title')
  return {
    fieldPropertyIds: fields.map((p) => p.id),
    requiredPropertyIds: title ? [title.id] : [],
    labels: {},
    thankYou: '',
    publicLink: false,
  }
}

export function presentationRowHeight(settings: TablePresentation): number {
  return settings.wrapCells || settings.rowHeight === 'tall'
    ? 224
    : settings.rowHeight === 'compact'
      ? 112
      : 160
}
export function presentationWindow(count: number, scrollTop: number, settings: TablePresentation) {
  const height = presentationRowHeight(settings),
    start = Math.min(count, Math.max(0, Math.floor(Math.max(0, scrollTop) / height) - 2)),
    end = Math.min(count, start + 10)
  return { height, start, end, before: start * height, after: (count - end) * height }
}
export function presentationColumns(state: DatabaseState, config: ViewConfig) {
  const title = state.properties.find((p) => p.type === 'title' && p.deletedAt === null)!
  const active = config.visiblePropertyIds
    .map((id) => state.properties.find((p) => p.id === id && p.deletedAt === null))
    .filter((p): p is DatabaseState['properties'][number] => !!p && p.id !== title.id)
  const pins = config.table?.pinnedPropertyIds ?? []
  const ordered = [
    title,
    ...pins.map((id) => active.find((p) => p.id === id)).filter((p): p is typeof title => !!p),
    ...active.filter((p) => !pins.includes(p.id)),
  ]
  let offset = 0
  return ordered.map((p) => {
    const width = config.table?.columnWidths[p.id] ?? (p.type === 'title' ? 240 : 200),
      pinned = p.type === 'title' || pins.includes(p.id),
      result = { property: p, width, pinned, offset: pinned ? offset : 0 }
    if (pinned) offset += width
    return result
  })
}
export function validatePresentation(state: DatabaseState, view: DatabaseView): void {
  const c = view.config
  if (c.table !== undefined) {
    const x = c.table
    dbAssert(
      x &&
        typeof x === 'object' &&
        Object.keys(x).every((k) =>
          ['columnWidths', 'pinnedPropertyIds', 'rowHeight', 'wrapCells'].includes(k),
        ) &&
        ['compact', 'default', 'tall'].includes(x.rowHeight) &&
        typeof x.wrapCells === 'boolean' &&
        x.columnWidths &&
        typeof x.columnWidths === 'object' &&
        !Array.isArray(x.columnWidths) &&
        Array.isArray(x.pinnedPropertyIds),
      'invalid_presentation',
      'Invalid table presentation',
    )
    dbAssert(
      !x.wrapCells || x.rowHeight === 'tall',
      'invalid_presentation',
      'Wrapped cells require tall rows',
    )
    dbAssert(
      Object.keys(x.columnWidths).length <= 100 &&
        Object.entries(x.columnWidths).every(([id, width]) => {
          activeProperty(state, id)
          return Number.isInteger(width) && width >= 60 && width <= 600
        }),
      'invalid_presentation',
      'Column widths must be integers from 60 to 600',
    )
    dbAssert(
      x.pinnedPropertyIds.length <= 2 &&
        new Set(x.pinnedPropertyIds).size === x.pinnedPropertyIds.length,
      'invalid_presentation',
      'Pin at most two additional columns',
    )
    x.pinnedPropertyIds.forEach((id) =>
      dbAssert(
        activeProperty(state, id).type !== 'title' && c.visiblePropertyIds.includes(id),
        'invalid_presentation',
        'Pinned properties must be visible non-title properties',
      ),
    )
  }
  if (c.list !== undefined) {
    const x = c.list
    dbAssert(
      x &&
        typeof x === 'object' &&
        Object.keys(x).every((k) => ['showPropertyIds', 'density'].includes(k)) &&
        ['compact', 'default'].includes(x.density) &&
        Array.isArray(x.showPropertyIds) &&
        x.showPropertyIds.length <= 3 &&
        new Set(x.showPropertyIds).size === x.showPropertyIds.length,
      'invalid_presentation',
      'List shows at most three distinct properties',
    )
    x.showPropertyIds.forEach((id) =>
      dbAssert(
        activeProperty(state, id).type !== 'title',
        'invalid_presentation',
        'List title is always shown',
      ),
    )
  }
  if (c.gallery !== undefined) {
    const x = c.gallery
    dbAssert(
      x &&
        typeof x === 'object' &&
        Object.keys(x).every((k) =>
          ['coverPropertyId', 'fit', 'size', 'showPropertyIds'].includes(k),
        ) &&
        ['cover', 'contain'].includes(x.fit) &&
        ['small', 'medium', 'large'].includes(x.size) &&
        Array.isArray(x.showPropertyIds) &&
        x.showPropertyIds.length <= 4 &&
        new Set(x.showPropertyIds).size === x.showPropertyIds.length,
      'invalid_presentation',
      'Invalid gallery settings',
    )
    if (x.coverPropertyId !== null) activeProperty(state, x.coverPropertyId)
    x.showPropertyIds.forEach((id) =>
      dbAssert(
        activeProperty(state, id).type !== 'title',
        'invalid_presentation',
        'The gallery title is always shown',
      ),
    )
  }
  if (c.feed !== undefined) {
    const x = c.feed
    dbAssert(
      x &&
        typeof x === 'object' &&
        Object.keys(x).every((k) => ['datePropertyId', 'showPropertyIds', 'order'].includes(k)) &&
        ['newest', 'oldest'].includes(x.order) &&
        Array.isArray(x.showPropertyIds) &&
        x.showPropertyIds.length <= 4,
      'invalid_presentation',
      'Invalid feed settings',
    )
    if (x.datePropertyId !== null) activeProperty(state, x.datePropertyId)
  }
  if (c.form !== undefined) {
    const x = c.form
    dbAssert(
      x &&
        typeof x === 'object' &&
        Object.keys(x).every((k) =>
          ['fieldPropertyIds', 'requiredPropertyIds', 'labels', 'thankYou', 'publicLink'].includes(
            k,
          ),
        ) &&
        Array.isArray(x.fieldPropertyIds) &&
        x.fieldPropertyIds.length <= 100 &&
        new Set(x.fieldPropertyIds).size === x.fieldPropertyIds.length &&
        Array.isArray(x.requiredPropertyIds) &&
        typeof x.publicLink === 'boolean' &&
        typeof x.thankYou === 'string' &&
        x.thankYou.length <= 2000,
      'invalid_presentation',
      'Invalid form settings',
    )
    for (const id of x.fieldPropertyIds) {
      const p = activeProperty(state, id)
      dbAssert(
        !['formula', 'rollup', 'created_time', 'edited_time'].includes(p.type),
        'invalid_presentation',
        'A form cannot ask for a computed property',
      )
    }
    for (const id of x.requiredPropertyIds)
      dbAssert(
        x.fieldPropertyIds.includes(id),
        'invalid_presentation',
        'A required field must be on the form',
      )
    for (const key of Object.keys(x.labels)) activeProperty(state, key)
  }
  if (['table', 'list', 'gallery', 'feed'].includes(view.layout)) {
    const title = state.properties.find((p) => p.type === 'title' && p.deletedAt === null)!
    dbAssert(
      c.visiblePropertyIds.includes(title.id),
      'invalid_presentation',
      'Title must stay visible in table and list views',
    )
  }
}
