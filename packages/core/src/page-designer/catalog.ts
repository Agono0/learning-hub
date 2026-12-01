/**
 * The page designer's widget catalogue, canvas editing operations, layout sets
 * and templates (spec 06 DSG-003 to DSG-005, DSG-007, DSG-008, DSG-010 to
 * DSG-014, DSG-050). The settings panel itself (DSG-006) is not here: these are
 * the pure operations it drives.
 *
 * Every operation is pure and returns a new layout, so the canvas can keep undo
 * history by holding on to the previous value. Sizes are clamped to the
 * catalogue's constraints and placements are found by scanning the grid, so a
 * widget added from the panel never lands on top of another one.
 */
import {
  GRID_COLUMNS,
  MAX_WIDGETS_PER_LAYOUT,
  emptyPageLayout,
  resolveLayoutAt,
  widgetConstraints,
  type LayoutBreakpoint,
  type PageLayout,
  type PageStyle,
  type WidgetOverride,
  type WidgetPlacement,
} from './layout'

export type WidgetGroup = 'learning' | 'focus' | 'data' | 'content' | 'decor'

export interface CatalogEntry {
  type: string
  group: WidgetGroup
  /** i18n key for the panel label; the strings live in the lane catalogue. */
  labelKey: string
  descriptionKey: string
}

/** The panel's groups, in the order the panel shows them (DSG-004). */
export const WIDGET_GROUPS: readonly WidgetGroup[] = [
  'learning',
  'focus',
  'data',
  'content',
  'decor',
] as const

/** Every widget the designer can place (DSG-010 to DSG-014). */
export const WIDGET_CATALOG: readonly CatalogEntry[] = [
  {
    type: 'review_queue',
    group: 'learning',
    labelKey: 'designer.widget.reviewQueue',
    descriptionKey: 'designer.widget.reviewQueue.hint',
  },
  {
    type: 'daily_loop',
    group: 'learning',
    labelKey: 'designer.widget.dailyLoop',
    descriptionKey: 'designer.widget.dailyLoop.hint',
  },
  {
    type: 'streak',
    group: 'learning',
    labelKey: 'designer.widget.streak',
    descriptionKey: 'designer.widget.streak.hint',
  },
  {
    type: 'timer',
    group: 'focus',
    labelKey: 'designer.widget.timer',
    descriptionKey: 'designer.widget.timer.hint',
  },
  {
    type: 'analytics_glimpse',
    group: 'data',
    labelKey: 'designer.widget.analytics',
    descriptionKey: 'designer.widget.analytics.hint',
  },
  {
    type: 'graph',
    group: 'data',
    labelKey: 'designer.widget.graph',
    descriptionKey: 'designer.widget.graph.hint',
  },
  {
    type: 'calendar',
    group: 'data',
    labelKey: 'designer.widget.calendar',
    descriptionKey: 'designer.widget.calendar.hint',
  },
  {
    type: 'note',
    group: 'content',
    labelKey: 'designer.widget.note',
    descriptionKey: 'designer.widget.note.hint',
  },
  {
    type: 'image',
    group: 'content',
    labelKey: 'designer.widget.image',
    descriptionKey: 'designer.widget.image.hint',
  },
  {
    type: 'quote',
    group: 'content',
    labelKey: 'designer.widget.quote',
    descriptionKey: 'designer.widget.quote.hint',
  },
  {
    type: 'widget_block',
    group: 'content',
    labelKey: 'designer.widget.block',
    descriptionKey: 'designer.widget.block.hint',
  },
  {
    type: 'spacer',
    group: 'decor',
    labelKey: 'designer.widget.spacer',
    descriptionKey: 'designer.widget.spacer.hint',
  },
]

export function catalogEntry(type: string): CatalogEntry | null {
  return WIDGET_CATALOG.find((entry) => entry.type === type) ?? null
}

/** The panel's contents, grouped and in panel order. */
export function catalogByGroup(): Array<{ group: WidgetGroup; entries: CatalogEntry[] }> {
  return WIDGET_GROUPS.map((group) => ({
    group,
    entries: WIDGET_CATALOG.filter((entry) => entry.group === group),
  })).filter((section) => section.entries.length > 0)
}

function overlaps(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

/**
 * The first free slot for a widget of this size, scanning row by row from the
 * top left. Returns null when the grid is full.
 */
export function findFreeSlot(
  widgets: readonly WidgetPlacement[],
  size: { w: number; h: number },
): { x: number; y: number } | null {
  const taken = widgets.filter((widget) => !widget.hidden)
  const lastRow = taken.reduce((max, widget) => Math.max(max, widget.y + widget.h), 0)
  for (let y = 0; y <= lastRow + size.h; y += 1) {
    for (let x = 0; x + size.w <= GRID_COLUMNS; x += 1) {
      const candidate = { x, y, w: size.w, h: size.h }
      if (!taken.some((widget) => overlaps(candidate, widget))) return { x, y }
    }
  }
  return null
}

export type LayoutEditResult =
  | { ok: true; layout: PageLayout }
  | { ok: false; reason: 'unknown_type' | 'unknown_widget' | 'full' | 'duplicate_id' }

function clampSize(type: string, w: number, h: number): { w: number; h: number } {
  const c = widgetConstraints(type)
  return {
    w: Math.min(Math.max(Math.round(w), c.minW), c.maxW),
    h: Math.min(Math.max(Math.round(h), c.minH), c.maxH),
  }
}

/** Add a widget at a slot, or at the first free slot when none is given. */
export function addWidget(
  layout: PageLayout,
  type: string,
  options: { id?: string; x?: number; y?: number; w?: number; h?: number } = {},
): LayoutEditResult {
  if (!catalogEntry(type)) return { ok: false, reason: 'unknown_type' }
  if (layout.widgets.length >= MAX_WIDGETS_PER_LAYOUT) return { ok: false, reason: 'full' }

  const constraint = widgetConstraints(type)
  const size = clampSize(type, options.w ?? constraint.defaultW, options.h ?? constraint.defaultH)
  const id = options.id ?? `${type}-${layout.widgets.length + 1}-${Date.now().toString(36)}`
  if (layout.widgets.some((widget) => widget.id === id)) {
    return { ok: false, reason: 'duplicate_id' }
  }
  const slot =
    options.x !== undefined && options.y !== undefined
      ? { x: options.x, y: options.y }
      : findFreeSlot(layout.widgets, size)
  if (!slot) return { ok: false, reason: 'full' }

  const placement: WidgetPlacement = {
    id,
    type,
    x: Math.min(Math.max(slot.x, 0), GRID_COLUMNS - size.w),
    y: Math.max(slot.y, 0),
    w: size.w,
    h: size.h,
  }
  return { ok: true, layout: { ...layout, widgets: [...layout.widgets, placement] } }
}

export function removeWidget(layout: PageLayout, id: string): LayoutEditResult {
  if (!layout.widgets.some((widget) => widget.id === id)) {
    return { ok: false, reason: 'unknown_widget' }
  }
  return { ok: true, layout: { ...layout, widgets: layout.widgets.filter((w) => w.id !== id) } }
}

export function moveWidget(
  layout: PageLayout,
  id: string,
  to: { x: number; y: number },
): LayoutEditResult {
  const widget = layout.widgets.find((w) => w.id === id)
  if (!widget) return { ok: false, reason: 'unknown_widget' }
  const x = Math.min(Math.max(Math.round(to.x), 0), GRID_COLUMNS - widget.w)
  const y = Math.max(Math.round(to.y), 0)
  return {
    ok: true,
    layout: {
      ...layout,
      widgets: layout.widgets.map((w) => (w.id === id ? { ...w, x, y } : w)),
    },
  }
}

/** Resize a widget, clamped to its catalogue constraints and to the grid. */
export function resizeWidget(
  layout: PageLayout,
  id: string,
  size: { w: number; h: number },
): LayoutEditResult {
  const widget = layout.widgets.find((w) => w.id === id)
  if (!widget) return { ok: false, reason: 'unknown_widget' }
  const clamped = clampSize(widget.type, size.w, size.h)
  const w = Math.min(clamped.w, GRID_COLUMNS - widget.x)
  return {
    ok: true,
    layout: {
      ...layout,
      widgets: layout.widgets.map((w2) => (w2.id === id ? { ...w2, w, h: clamped.h } : w2)),
    },
  }
}

/** Set or clear one breakpoint's override for a widget. */
export function setWidgetOverride(
  layout: PageLayout,
  id: string,
  breakpoint: LayoutBreakpoint,
  override: WidgetOverride | null,
): LayoutEditResult {
  const widget = layout.widgets.find((w) => w.id === id)
  if (!widget) return { ok: false, reason: 'unknown_widget' }
  return {
    ok: true,
    layout: {
      ...layout,
      widgets: layout.widgets.map((w) => {
        if (w.id !== id) return w
        const overrides = { ...(w.overrides ?? {}) }
        if (override === null) delete overrides[breakpoint]
        else overrides[breakpoint] = override
        return { ...w, overrides: Object.keys(overrides).length ? overrides : undefined }
      }),
    },
  }
}

/** Theme overrides per layout (DSG-050): a layout may restyle one or more tokens. */
export function applyThemeOverrides(
  layout: PageLayout,
  overrides: Partial<PageStyle> | null | undefined,
): PageLayout {
  if (!overrides) return layout
  return { ...layout, style: { ...layout.style, ...overrides } }
}

export interface PageLayoutSet {
  /** Layouts by name, e.g. desktop, tablet, print. */
  layouts: Record<string, PageLayout>
  /** Which layout the page opens with (DSG-007). */
  defaultLayout: string
}

export const DEFAULT_LAYOUT_NAME = 'desktop'

export function createLayoutSet(pageId: string): PageLayoutSet {
  return {
    layouts: { [DEFAULT_LAYOUT_NAME]: emptyPageLayout(pageId) },
    defaultLayout: DEFAULT_LAYOUT_NAME,
  }
}

export function addLayout(set: PageLayoutSet, name: string, pageId: string): PageLayoutSet {
  if (set.layouts[name]) return set
  return { ...set, layouts: { ...set.layouts, [name]: emptyPageLayout(pageId) } }
}

/** Remove a layout, refusing to remove the last one. */
export function removeLayout(set: PageLayoutSet, name: string): PageLayoutSet {
  if (!set.layouts[name] || Object.keys(set.layouts).length === 1) return set
  const layouts = { ...set.layouts }
  delete layouts[name]
  const defaultLayout = set.defaultLayout === name ? Object.keys(layouts)[0]! : set.defaultLayout
  return { layouts, defaultLayout }
}

export function setDefaultLayout(set: PageLayoutSet, name: string): PageLayoutSet {
  if (!set.layouts[name]) return set
  return { ...set, defaultLayout: name }
}

export interface LayoutTemplate {
  name: string
  labelKey: string
  /** Widgets the template places, in reading order. */
  widgets: Array<{ type: string; w?: number; h?: number }>
}

/** Starting points the designer offers, and what reset restores (DSG-008, DSG-009). */
export const LAYOUT_TEMPLATES: readonly LayoutTemplate[] = [
  { name: 'blank', labelKey: 'designer.template.blank', widgets: [] },
  {
    name: 'focus',
    labelKey: 'designer.template.focus',
    widgets: [
      { type: 'timer', w: 4, h: 3 },
      { type: 'streak', w: 3, h: 2 },
    ],
  },
  {
    name: 'review',
    labelKey: 'designer.template.review',
    widgets: [
      { type: 'review_queue', w: 8, h: 5 },
      { type: 'analytics_glimpse', w: 4, h: 4 },
      { type: 'daily_loop', w: 6, h: 4 },
    ],
  },
  {
    name: 'reader',
    labelKey: 'designer.template.reader',
    widgets: [
      { type: 'note', w: 8, h: 12 },
      { type: 'quote', w: 4, h: 2 },
    ],
  },
]

export function templateByName(name: string): LayoutTemplate | null {
  return LAYOUT_TEMPLATES.find((template) => template.name === name) ?? null
}

/** Build a layout from a template, or null for a template that does not exist. */
export function layoutFromTemplate(pageId: string, templateName: string): PageLayout | null {
  const template = templateByName(templateName)
  if (!template) return null
  let layout = emptyPageLayout(pageId)
  for (const [index, spec] of template.widgets.entries()) {
    const result = addWidget(layout, spec.type, {
      id: `${spec.type}-${index + 1}`,
      w: spec.w,
      h: spec.h,
    })
    if (result.ok) layout = result.layout
  }
  return layout
}

/** Reset a layout to a template, keeping the page's style tokens. */
export function resetLayoutToTemplate(layout: PageLayout, templateName: string): PageLayout | null {
  const rebuilt = layoutFromTemplate(layout.pageId, templateName)
  if (!rebuilt) return null
  return { ...rebuilt, style: { ...layout.style } }
}

/** What the reader renders: resolved, packed and without hidden widgets. */
export function readerWidgets(layout: PageLayout, breakpoint: LayoutBreakpoint) {
  return resolveLayoutAt(layout, breakpoint).filter((widget) => !widget.hidden)
}
