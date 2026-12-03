/**
 * The designer's accessibility check panel (DSG-306).
 *
 * Seven checks run over the current layout revision and produce issues with a rule id, the widget
 * they belong to and a severity. Blocking issues stop a marketplace publish (MKT-021) and never
 * stop local saving. The report is tied to the revision it was computed for, so the marketplace can
 * trust it for that revision only.
 *
 * AS-BUILT: `../a11y/page-rules.ts` checks page *body* content (image alt, heading jumps, link text,
 * table headers); this module checks the *layout*: widgets, motion, focus order and cover scrim.
 * Contrast math is not restated here, the caller passes the ratio the token engine computed.
 */

export const A11Y_CHECK_RULES = [
  'contrast',
  'widget-title',
  'chart-table',
  'motion-static',
  'focus-order',
  'touch-target',
  'cover-scrim',
] as const

export type A11yCheckRule = (typeof A11Y_CHECK_RULES)[number]

/** Blocking issues stop the marketplace publish step; everything else is advisory (rule 2). */
export const BLOCKING_RULES: readonly A11yCheckRule[] = ['contrast', 'widget-title', 'focus-order']

/** Re-run debounce while editing (rule 4). */
export const A11Y_CHECK_DEBOUNCE_MS = 300
/** Minimum touch target from the WCAG 2.2 rule the app already ships (DSG-306 rule 1). */
export const MIN_TOUCH_TARGET_PX = 44

export type A11ySeverity = 'blocking' | 'advisory'

export interface WidgetCheckInput {
  id: string
  /** Widget title; a widget with no title fails `widget-title`. */
  title?: string
  kind?: 'chart' | 'gauge' | 'progress' | 'timer' | 'text' | 'list' | 'table' | 'unknown'
  /** Computed text contrast ratio, when the widget paints text. */
  contrastRatio?: number
  /** True when the text is large enough for the 3:1 threshold. */
  largeText?: boolean
  /** Chart or gauge widgets need a "View as table" alternative. */
  hasTableFallback?: boolean
  animated?: boolean
  /** Attribute the reduced-motion path reads (DSG-303 rule 6). */
  staticStateAttribute?: string
  /** Smallest interactive target inside the widget. */
  touchTargetPx?: number
  /** Text sits on a cover or scene image. */
  textOverCover?: boolean
  /** A scrim is present and passing. */
  hasScrim?: boolean
}

export interface A11yIssue {
  rule: A11yCheckRule
  widgetId: string
  severity: A11ySeverity
  /** Plain explanation plus the fix, for the panel row (rule 3). */
  fix: string
}

export interface LayoutA11yReport {
  /** Layout revision the report belongs to (rule 6). */
  revision: number
  issues: A11yIssue[]
  blocking: number
  advisory: number
  /** True when nothing was found, so the panel shows a confirmation rather than an empty list (rule 7). */
  ok: boolean
}

export interface LayoutA11yInput {
  revision: number
  widgets: readonly WidgetCheckInput[]
  /** Reading order the layout currently produces; compared with the expected order for `focus-order`. */
  focusOrder?: readonly string[]
  expectedFocusOrder?: readonly string[]
}

function severityOf(rule: A11yCheckRule): A11ySeverity {
  return BLOCKING_RULES.includes(rule) ? 'blocking' : 'advisory'
}

/** Every listed check, with a failing and a passing path (acceptance 1). */
export function checkLayoutA11y(input: LayoutA11yInput): LayoutA11yReport {
  const issues: A11yIssue[] = []
  const push = (rule: A11yCheckRule, widgetId: string, fix: string) => {
    issues.push({ rule, widgetId, severity: severityOf(rule), fix })
  }

  for (const widget of input.widgets) {
    const threshold = widget.largeText ? 3 : 4.5
    if (typeof widget.contrastRatio === 'number' && widget.contrastRatio < threshold) {
      push(
        'contrast',
        widget.id,
        `Text contrast ${widget.contrastRatio.toFixed(2)}:1 is below ${threshold}:1; darken the text or the surface behind it.`,
      )
    }
    if (!widget.title || widget.title.trim() === '') {
      push(
        'widget-title',
        widget.id,
        'Give the widget a title; it becomes the region label and the heading.',
      )
    }
    if ((widget.kind === 'chart' || widget.kind === 'gauge') && widget.hasTableFallback === false) {
      push('chart-table', widget.id, 'Turn on "View as table" so the data is readable as text.')
    }
    if (widget.animated === true && !widget.staticStateAttribute) {
      push(
        'motion-static',
        widget.id,
        'Set a static state attribute; reduced motion has nothing to read otherwise.',
      )
    }
    if (typeof widget.touchTargetPx === 'number' && widget.touchTargetPx < MIN_TOUCH_TARGET_PX) {
      push(
        'touch-target',
        widget.id,
        `Tap target is ${widget.touchTargetPx}px; make it at least ${MIN_TOUCH_TARGET_PX}px.`,
      )
    }
    if (widget.textOverCover === true && widget.hasScrim === false) {
      push('cover-scrim', widget.id, 'Text on a cover needs a scrim; turn on "Text readability".')
    }
  }

  if (input.focusOrder && input.expectedFocusOrder) {
    const mismatch = input.focusOrder.findIndex(
      (id, index) => id !== input.expectedFocusOrder?.[index],
    )
    if (mismatch >= 0) {
      const widgetId = input.focusOrder[mismatch] ?? 'layout'
      push(
        'focus-order',
        widgetId,
        'Tab order does not match visual reading order; check the placement order.',
      )
    }
  }

  const blocking = issues.filter((i) => i.severity === 'blocking').length
  return {
    revision: input.revision,
    issues,
    blocking,
    advisory: issues.length - blocking,
    ok: issues.length === 0,
  }
}

/** Blocking issues stop the marketplace publish step only; local saving is never blocked (rule 5). */
export function a11yBlocksPublish(report: LayoutA11yReport): boolean {
  return report.blocking > 0
}

/** A report is trusted for its own revision only (rule 6). */
export function a11yReportTrustedFor(report: LayoutA11yReport, revision: number): boolean {
  return report.revision === revision
}
