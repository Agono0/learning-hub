/**
 * Print and PDF export of a designed page (DSG-407).
 *
 * Print is single column and static: density and motion are ignored, collapsed sections expand, and
 * every widget prints its title, values and an "as of" timestamp. Interactive controls are dropped,
 * empty widgets print "no data" rather than a blank box, and a widget that fits on one page is never
 * split across two. Export runs locally, so nothing is uploaded.
 */

export type PrintWidgetKind =
  'chart' | 'gauge' | 'progress' | 'timer' | 'text' | 'list' | 'table' | 'control' | 'unknown'

export interface PrintWidgetInput {
  id: string
  title: string
  kind: PrintWidgetKind
  /** Current values as text; empty means the widget has no data. */
  values?: string
  /** Snapshot time of the values. */
  asOf?: number
  /** Height estimate in print units, used for the page break decision. */
  heightPx?: number
  hasTableFallback?: boolean
}

export interface PrintWidget {
  id: string
  title: string
  values: string
  asOf: number | null
  /** Chart caption plus its table alternative when one exists (rule 2). */
  caption: string | null
  table: boolean
}

export interface PrintOptions {
  /** Force a light background even when the theme is dark (rule 5). */
  lightBackground?: boolean
  includeTables?: boolean
  includeFooter?: boolean
}

export interface PrintPlan {
  /** Single column, in reading order (rule 1). */
  widgets: PrintWidget[]
  /** True when the plan forced a light background for print. */
  lightBackground: boolean
  footer: string | null
  /** Always false: the export never uploads (rule 6). */
  uploads: false
}

export const PRINT_PAGE_HEIGHT_PX = 1000

/** Interactive controls are omitted and empty widgets print "no data" (rule 3). */
export function printWidget(
  widget: PrintWidgetInput,
  options: PrintOptions = {},
): PrintWidget | null {
  if (widget.kind === 'control') return null
  const values = (widget.values ?? '').trim()
  const isChart = widget.kind === 'chart' || widget.kind === 'gauge'
  return {
    id: widget.id,
    title: widget.title,
    values: values === '' ? 'no data' : values,
    asOf: widget.asOf ?? null,
    caption: isChart ? widget.title : null,
    table: options.includeTables !== false && isChart && widget.hasTableFallback === true,
  }
}

export function printPlan(input: {
  widgets: readonly PrintWidgetInput[]
  title: string
  date: string
  appName?: string
  theme?: 'light' | 'dark'
  options?: PrintOptions
}): PrintPlan {
  const options = input.options ?? {}
  const widgets = input.widgets
    .map((w) => printWidget(w, options))
    .filter((w): w is PrintWidget => w !== null)
  const lightBackground = options.lightBackground ?? input.theme === 'dark'
  const footer =
    options.includeFooter === false
      ? null
      : `${input.title} · ${input.date} · ${input.appName ?? 'Learning HUB'}`
  return { widgets, lightBackground, footer, uploads: false }
}

export interface PageBreakPlan {
  pages: string[][]
  /** Widgets that had to be split because they are taller than a page. */
  split: string[]
}

/** Pack widgets into pages without splitting one that fits on a single page (rule 4). */
export function paginate(
  widgets: readonly PrintWidgetInput[],
  pageHeight = PRINT_PAGE_HEIGHT_PX,
): PageBreakPlan {
  const pages: string[][] = []
  const split: string[] = []
  let current: string[] = []
  let used = 0
  for (const widget of widgets) {
    if (widget.kind === 'control') continue
    const height = Math.min(widget.heightPx ?? pageHeight / 4, pageHeight)
    if (widget.heightPx !== undefined && widget.heightPx > pageHeight) split.push(widget.id)
    if (used + height > pageHeight && current.length > 0) {
      pages.push(current)
      current = []
      used = 0
    }
    current.push(widget.id)
    used += height
  }
  if (current.length > 0) pages.push(current)
  return { pages, split }
}
