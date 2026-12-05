/**
 * Built-in layout templates and reset (spec 06.01 DSG-008): a template is a plain `LayoutDoc` in the same format
 * as a marketplace layout, so applying one, sharing one and importing one are the same code path. Applying a
 * template always creates a NEW layout; it never overwrites the learner's other dashboards.
 *
 * Templates name only first-party widget ids. A widget that is not installed still gets a placement, and the
 * renderer shows it as unsupported, so a template never silently drops something.
 */
import { GRID_COLUMNS, type Breakpoint, type Box, type LayoutDoc, type Placement } from './schema'
import { DASHBOARD_LAYOUT_ID } from './migrate'

export interface TemplateTile {
  widget: string
  /** Columns out of 12. */
  span: number
  /** Rows; the dashboard grid uses 24px rows, so 8 is a standard card. */
  rows?: number
}

export interface LayoutTemplate {
  id: string
  /** English default. The UI shows `designer.layout.template.<id>` when it exists. */
  name: string
  /** Widgets in reading order; tiles are packed left to right, wrapping when a row fills. */
  tiles: TemplateTile[]
}

const DEFAULT_ROWS = 8

export const LAYOUT_TEMPLATES: readonly LayoutTemplate[] = [
  {
    id: 'minimal',
    name: 'Minimal',
    tiles: [
      { widget: 'stats', span: 12, rows: 6 },
      { widget: 'daily-loop', span: 12, rows: 10 },
      { widget: 'agenda', span: 6 },
      { widget: 'quote', span: 6 },
    ],
  },
  {
    id: 'focus',
    name: 'Focus',
    tiles: [
      { widget: 'timer', span: 12, rows: 10 },
      { widget: 'open-loops', span: 12 },
      { widget: 'stats', span: 6, rows: 6 },
      { widget: 'agenda', span: 6, rows: 6 },
    ],
  },
  {
    id: 'exam-prep',
    name: 'Exam prep',
    tiles: [
      { widget: 'daily-loop', span: 12, rows: 10 },
      { widget: 'untested', span: 6 },
      { widget: 'analytics-glimpse', span: 6 },
      { widget: 'insights', span: 6 },
      { widget: 'stats', span: 6, rows: 6 },
    ],
  },
  {
    id: 'reading',
    name: 'Reading',
    tiles: [
      { widget: 'daily-loop', span: 12 },
      { widget: 'insights', span: 6 },
      { widget: 'untested', span: 6 },
      { widget: 'quote', span: 12, rows: 5 },
    ],
  },
  {
    id: 'gamer',
    name: 'Gamer',
    tiles: [
      { widget: 'analytics-glimpse', span: 6, rows: 7 },
      { widget: 'stats', span: 6, rows: 7 },
      { widget: 'daily-loop', span: 12 },
      { widget: 'timeline', span: 12, rows: 7 },
    ],
  },
  {
    id: 'planner',
    name: 'Planner',
    tiles: [
      { widget: 'agenda', span: 12 },
      { widget: 'open-loops', span: 6 },
      { widget: 'timeline', span: 6 },
      { widget: 'daily-loop', span: 12 },
      { widget: 'quote', span: 12, rows: 5 },
    ],
  },
]

export function findTemplate(id: string): LayoutTemplate | null {
  return LAYOUT_TEMPLATES.find((t) => t.id === id) ?? null
}

/** Pack tiles into rows: left to right, wrapping when the next tile does not fit. */
export function packTiles(tiles: readonly TemplateTile[]): Array<{ tile: TemplateTile; box: Box }> {
  const out: Array<{ tile: TemplateTile; box: Box }> = []
  let x = 0
  let y = 0
  let rowHeight = 0
  for (const tile of tiles) {
    const w = Math.max(1, Math.min(GRID_COLUMNS, Math.round(tile.span)))
    const h = Math.max(1, Math.round(tile.rows ?? DEFAULT_ROWS))
    if (x + w > GRID_COLUMNS) {
      y += rowHeight
      x = 0
      rowHeight = 0
    }
    out.push({ tile, box: { x, y, w, h } })
    x += w
    rowHeight = Math.max(rowHeight, h)
    if (x >= GRID_COLUMNS) {
      y += rowHeight
      x = 0
      rowHeight = 0
    }
  }
  return out
}

/**
 * A template as a `LayoutDoc`. `md` mirrors `lg`; `sm` stacks every tile full width in reading order, because a
 * phone column that is six of twelve is too narrow to read.
 */
export function templateDoc(
  templateId: string,
  opts: { id?: string; name?: string; extra?: Record<string, unknown> } = {},
): LayoutDoc {
  const template = findTemplate(templateId)
  if (!template) throw new Error(`Unknown layout template "${templateId}".`)
  const packed = packTiles(template.tiles)
  const items: Placement[] = packed.map(({ tile, box }, i) => {
    const pos: Partial<Record<Breakpoint, Box>> = { lg: box, md: { ...box } }
    return { id: `${tile.widget}-${i + 1}`, widget: tile.widget, config: {}, pos }
  })
  let y = 0
  for (const placement of items) {
    const lg = placement.pos.lg!
    placement.pos.sm = { x: 0, y, w: GRID_COLUMNS, h: lg.h }
    y += lg.h
  }
  return {
    v: 1,
    id: opts.id ?? `template-${template.id}`,
    name: opts.name ?? template.name,
    surface: 'dashboard',
    grid: { columns: GRID_COLUMNS, rowHeight: 24, gap: 12 },
    breakpoints: { sm: 0, md: 720, lg: 1100 },
    items,
    ...(opts.extra ? { extra: opts.extra } : {}),
  }
}

/** Stable, human-readable id for a new layout, unique against the ids already in use. */
export function nextLayoutId(base: string, taken: readonly string[]): string {
  const slug =
    base
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'layout'
  const used = new Set(taken)
  if (!used.has(slug)) return slug
  for (let n = 2; n < 1000; n += 1) {
    const candidate = `${slug}-${n}`
    if (!used.has(candidate)) return candidate
  }
  return `${slug}-${Date.now().toString(36)}`
}

/** The shipped dashboard is the legacy order; resetting restores exactly that document. */
export function isShippedLayout(doc: LayoutDoc): boolean {
  return doc.id === DASHBOARD_LAYOUT_ID
}
