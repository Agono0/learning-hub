/**
 * The page designer's layout document (spec 06 DSG-001, DSG-002, DSG-900 to
 * DSG-902, DSG-905).
 *
 * A layout is one document per page: a named breakpoint set, a grid placement
 * for every widget, optional per-breakpoint overrides, and the page's style
 * tokens. Everything here is pure: parse, resolve a breakpoint, pack the grid,
 * lint the result, and turn style tokens into CSS custom properties. No DOM, no
 * database, no React, so the same code runs in the designer, in the reader and
 * in a test.
 */
import { z } from 'zod'

/** The named breakpoint set shared by the designer and the reader (DSG-900). */
export const LAYOUT_BREAKPOINTS = ['sm', 'md', 'lg', 'xl'] as const
export type LayoutBreakpoint = (typeof LAYOUT_BREAKPOINTS)[number]

/** The narrowest viewport each breakpoint covers, in CSS pixels. */
export const BREAKPOINT_MIN_WIDTH: Readonly<Record<LayoutBreakpoint, number>> = {
  sm: 0,
  md: 640,
  lg: 1024,
  xl: 1280,
}

/** The grid every layout places widgets on. */
export const GRID_COLUMNS = 12
export const GRID_ROW_HEIGHT_PX = 8
export const MAX_WIDGETS_PER_LAYOUT = 120

export interface WidgetSizeConstraint {
  minW: number
  minH: number
  maxW: number
  maxH: number
  defaultW: number
  defaultH: number
}

/**
 * Per-widget size constraints (DSG-901). A type missing here falls back to
 * `DEFAULT_WIDGET_CONSTRAINT`, and the linter reports it as unknown rather than
 * silently accepting any size.
 */
export const WIDGET_SIZE_CONSTRAINTS: Readonly<Record<string, WidgetSizeConstraint>> = {
  timer: { minW: 3, minH: 2, maxW: 6, maxH: 6, defaultW: 4, defaultH: 3 },
  daily_loop: { minW: 4, minH: 3, maxW: 12, maxH: 8, defaultW: 6, defaultH: 4 },
  review_queue: { minW: 4, minH: 3, maxW: 12, maxH: 10, defaultW: 6, defaultH: 5 },
  streak: { minW: 2, minH: 2, maxW: 6, maxH: 4, defaultW: 3, defaultH: 2 },
  analytics_glimpse: { minW: 4, minH: 3, maxW: 12, maxH: 8, defaultW: 6, defaultH: 4 },
  calendar: { minW: 4, minH: 4, maxW: 12, maxH: 12, defaultW: 6, defaultH: 6 },
  graph: { minW: 4, minH: 4, maxW: 12, maxH: 12, defaultW: 6, defaultH: 6 },
  note: { minW: 3, minH: 2, maxW: 12, maxH: 20, defaultW: 6, defaultH: 4 },
  image: { minW: 2, minH: 2, maxW: 12, maxH: 12, defaultW: 4, defaultH: 3 },
  quote: { minW: 3, minH: 1, maxW: 12, maxH: 6, defaultW: 6, defaultH: 2 },
  spacer: { minW: 1, minH: 1, maxW: 12, maxH: 4, defaultW: 12, defaultH: 1 },
  widget_block: { minW: 3, minH: 2, maxW: 12, maxH: 20, defaultW: 6, defaultH: 4 },
}

export const DEFAULT_WIDGET_CONSTRAINT: WidgetSizeConstraint = {
  minW: 1,
  minH: 1,
  maxW: GRID_COLUMNS,
  maxH: 20,
  defaultW: 4,
  defaultH: 3,
}

export function widgetConstraints(type: string): WidgetSizeConstraint {
  return WIDGET_SIZE_CONSTRAINTS[type] ?? DEFAULT_WIDGET_CONSTRAINT
}

export function isKnownWidgetType(type: string): boolean {
  return Object.prototype.hasOwnProperty.call(WIDGET_SIZE_CONSTRAINTS, type)
}

export const layoutBreakpointSchema = z.enum(LAYOUT_BREAKPOINTS)

/** A placement override at one breakpoint. Absent fields inherit from the base. */
export const widgetOverrideSchema = z.object({
  x: z
    .number()
    .int()
    .min(0)
    .max(GRID_COLUMNS - 1)
    .optional(),
  y: z.number().int().min(0).optional(),
  w: z.number().int().min(1).max(GRID_COLUMNS).optional(),
  h: z.number().int().min(1).max(40).optional(),
  hidden: z.boolean().optional(),
})

export type WidgetOverride = z.infer<typeof widgetOverrideSchema>

export const widgetPlacementSchema = z.object({
  id: z.string().min(1).max(120),
  type: z.string().min(1).max(60),
  x: z
    .number()
    .int()
    .min(0)
    .max(GRID_COLUMNS - 1),
  y: z.number().int().min(0),
  w: z.number().int().min(1).max(GRID_COLUMNS),
  h: z.number().int().min(1).max(40),
  hidden: z.boolean().optional(),
  pinned: z.boolean().optional(),
  overrides: z.partialRecord(layoutBreakpointSchema, widgetOverrideSchema).optional(),
})

export type WidgetPlacement = z.infer<typeof widgetPlacementSchema>

/** The page's style tokens (DSG-200, DSG-201, DSG-202, DSG-205, DSG-206). */
export const pageStyleSchema = z.object({
  /** Reading measure in characters, the one width that keeps prose readable. */
  widthCh: z.number().int().min(40).max(120),
  typeScale: z.enum(['compact', 'balanced', 'editorial']),
  lineHeight: z.number().min(1.2).max(2),
  /** Paragraph rhythm as a multiple of the base line height. */
  paragraphSpacing: z.number().min(0).max(3),
  density: z.enum(['comfortable', 'cozy', 'compact']),
  cover: z
    .object({
      url: z.string().min(1).max(2000),
      heightPx: z.number().int().min(80).max(480),
    })
    .nullable(),
})

export type PageStyle = z.infer<typeof pageStyleSchema>

/** What a page starts with, and what a workspace default inherits from. */
export const DEFAULT_PAGE_STYLE: PageStyle = {
  widthCh: 72,
  typeScale: 'balanced',
  lineHeight: 1.6,
  paragraphSpacing: 1,
  density: 'comfortable',
  cover: null,
}

export const pageLayoutSchema = z.object({
  version: z.literal(1),
  pageId: z.string().min(1).max(120),
  /** Which breakpoints this layout was designed against, narrowest first. */
  breakpoints: z.array(layoutBreakpointSchema).min(1),
  style: pageStyleSchema,
  widgets: z.array(widgetPlacementSchema).max(MAX_WIDGETS_PER_LAYOUT),
})

export type PageLayout = z.infer<typeof pageLayoutSchema>

export function parsePageLayout(input: unknown): PageLayout {
  return pageLayoutSchema.parse(input)
}

export function emptyPageLayout(pageId: string): PageLayout {
  return {
    version: 1,
    pageId,
    breakpoints: [...LAYOUT_BREAKPOINTS],
    style: { ...DEFAULT_PAGE_STYLE },
    widgets: [],
  }
}

/**
 * Breakpoints at or above the given one, widest first, so the target lands last
 * and its own override wins: at `lg` the `xl` and `lg` overrides apply, while at
 * `sm` every override from `xl` down to `sm` applies in that order. A narrow
 * override therefore never leaks into a wider viewport; wide designs flow down.
 */
function cascadeFor(breakpoint: LayoutBreakpoint): LayoutBreakpoint[] {
  const index = LAYOUT_BREAKPOINTS.indexOf(breakpoint)
  return LAYOUT_BREAKPOINTS.slice(index).reverse()
}

export interface ResolvedWidget extends WidgetPlacement {
  hidden: boolean
  pinned: boolean
  /** The breakpoint whose override supplied this placement, or null for the base. */
  resolvedFrom: LayoutBreakpoint | null
}

/**
 * Resolve one breakpoint (DSG-002). Overrides cascade from the widest breakpoint
 * down to the target, so a layout designed at `xl` degrades sensibly at `md`
 * without restating every field, and the target's own override wins over the
 * wider ones. Hidden widgets are returned with `hidden: true` rather than
 * dropped, so the designer can still show them; the reader filters them.
 */
export function resolveLayoutAt(
  layout: PageLayout,
  breakpoint: LayoutBreakpoint,
): ResolvedWidget[] {
  const cascade = cascadeFor(breakpoint)
  const resolved = layout.widgets.map((widget) => {
    let placement: ResolvedWidget = {
      ...widget,
      hidden: widget.hidden ?? false,
      pinned: widget.pinned ?? false,
      resolvedFrom: null,
    }
    for (const step of cascade) {
      const override = widget.overrides?.[step]
      if (!override) continue
      placement = {
        ...placement,
        ...(override.x !== undefined ? { x: override.x } : {}),
        ...(override.y !== undefined ? { y: override.y } : {}),
        ...(override.w !== undefined ? { w: override.w } : {}),
        ...(override.h !== undefined ? { h: override.h } : {}),
        ...(override.hidden !== undefined ? { hidden: override.hidden } : {}),
        resolvedFrom: step,
      }
    }
    // A widget may never be wider than the grid, whatever the cascade produced.
    return { ...placement, w: Math.min(placement.w, GRID_COLUMNS) }
  })

  return resolved.sort((a, b) => a.y - b.y || a.x - b.x || a.id.localeCompare(b.id))
}

function occupies(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

/**
 * Pack the grid (DSG-902). Widgets keep their reading order and are pushed down
 * until nothing overlaps, so a reflow never reorders what the page says. Pinned
 * widgets keep their row and act as obstacles. Idempotent: packing a packed
 * layout changes nothing.
 */
export function reflowWidgets(widgets: ResolvedWidget[]): ResolvedWidget[] {
  const placed: ResolvedWidget[] = []
  for (const widget of widgets) {
    if (widget.hidden) {
      placed.push(widget)
      continue
    }
    let candidate = { ...widget }
    if (!widget.pinned) {
      let guard = 0
      while (
        placed.some((other) => !other.hidden && occupies(candidate, other)) &&
        guard < MAX_WIDGETS_PER_LAYOUT * 40
      ) {
        candidate = { ...candidate, y: candidate.y + 1 }
        guard += 1
      }
    }
    placed.push(candidate)
  }
  return placed.sort((a, b) => a.y - b.y || a.x - b.x || a.id.localeCompare(b.id))
}

export type LayoutIssueCode =
  | 'duplicate_widget_id'
  | 'unknown_widget_type'
  | 'out_of_bounds'
  | 'below_min_size'
  | 'above_max_size'
  | 'overlap'
  | 'unknown_breakpoint_override'
  | 'measure_too_wide'
  | 'too_many_widgets'

export interface LayoutIssue {
  code: LayoutIssueCode
  widgetId?: string
  message: string
}

/**
 * Lint a layout (DSG-905). Every issue names the widget it belongs to, so the
 * designer can point at the block instead of showing a wall of text.
 */
export function lintLayout(layout: PageLayout): LayoutIssue[] {
  const issues: LayoutIssue[] = []
  const seen = new Set<string>()

  if (layout.widgets.length > MAX_WIDGETS_PER_LAYOUT) {
    issues.push({
      code: 'too_many_widgets',
      message: `A layout holds at most ${MAX_WIDGETS_PER_LAYOUT} widgets.`,
    })
  }

  for (const widget of layout.widgets) {
    if (seen.has(widget.id)) {
      issues.push({
        code: 'duplicate_widget_id',
        widgetId: widget.id,
        message: `Two widgets share the id ${widget.id}.`,
      })
    }
    seen.add(widget.id)

    if (!isKnownWidgetType(widget.type)) {
      issues.push({
        code: 'unknown_widget_type',
        widgetId: widget.id,
        message: `Unknown widget type ${widget.type}.`,
      })
    }

    const constraint = widgetConstraints(widget.type)
    if (widget.w < constraint.minW || widget.h < constraint.minH) {
      issues.push({
        code: 'below_min_size',
        widgetId: widget.id,
        message: `${widget.type} needs at least ${constraint.minW} by ${constraint.minH}.`,
      })
    }
    if (widget.w > constraint.maxW || widget.h > constraint.maxH) {
      issues.push({
        code: 'above_max_size',
        widgetId: widget.id,
        message: `${widget.type} takes at most ${constraint.maxW} by ${constraint.maxH}.`,
      })
    }
    if (widget.x + widget.w > GRID_COLUMNS) {
      issues.push({
        code: 'out_of_bounds',
        widgetId: widget.id,
        message: `${widget.id} runs past the ${GRID_COLUMNS} column grid.`,
      })
    }
    for (const key of Object.keys(widget.overrides ?? {})) {
      if (!(LAYOUT_BREAKPOINTS as readonly string[]).includes(key)) {
        issues.push({
          code: 'unknown_breakpoint_override',
          widgetId: widget.id,
          message: `${widget.id} has an override for unknown breakpoint ${key}.`,
        })
      }
    }
  }

  for (let i = 0; i < layout.widgets.length; i += 1) {
    for (let j = i + 1; j < layout.widgets.length; j += 1) {
      const a = layout.widgets[i]!
      const b = layout.widgets[j]!
      if (occupies(a, b)) {
        issues.push({
          code: 'overlap',
          widgetId: b.id,
          message: `${a.id} and ${b.id} overlap.`,
        })
      }
    }
  }

  if (layout.style.widthCh > 90) {
    issues.push({
      code: 'measure_too_wide',
      message: 'A reading measure wider than 90 characters tires the eye.',
    })
  }

  return issues
}

/**
 * Resolve the style a page actually renders with (DSG-206): a page overrides
 * its workspace defaults field by field, and an absent page field inherits.
 */
export function mergePageStyle(
  workspaceDefaults: Partial<PageStyle> | null | undefined,
  pageStyle: Partial<PageStyle> | null | undefined,
): PageStyle {
  return { ...DEFAULT_PAGE_STYLE, ...(workspaceDefaults ?? {}), ...(pageStyle ?? {}) }
}

/**
 * Style tokens as CSS custom properties (DSG-200, DSG-201, DSG-202, DSG-205).
 * The designer writes these on the page container; the reader inherits them, so
 * one document drives both surfaces.
 */
export function pageStyleToCssVars(style: PageStyle): Record<string, string> {
  const scale =
    style.typeScale === 'compact'
      ? { body: '0.9375rem', heading: '1.5rem' }
      : style.typeScale === 'editorial'
        ? { body: '1.125rem', heading: '2.25rem' }
        : { body: '1rem', heading: '1.875rem' }
  const densityGap =
    style.density === 'compact' ? '0.5rem' : style.density === 'cozy' ? '0.75rem' : '1rem'

  return {
    '--page-measure': `${style.widthCh}ch`,
    '--page-body-size': scale.body,
    '--page-heading-size': scale.heading,
    '--page-line-height': String(style.lineHeight),
    '--page-paragraph-space': `${(style.lineHeight * style.paragraphSpacing).toFixed(2)}rem`,
    '--page-widget-gap': densityGap,
    '--page-cover-height': style.cover ? `${style.cover.heightPx}px` : '0px',
  }
}

/** Style export and import (DSG-207): the tokens travel as one JSON object. */
export function exportPageStyle(style: PageStyle): string {
  return JSON.stringify(pageStyleSchema.parse(style), null, 2)
}

export function importPageStyle(raw: string): PageStyle | null {
  try {
    return pageStyleSchema.parse(JSON.parse(raw))
  } catch {
    return null
  }
}
