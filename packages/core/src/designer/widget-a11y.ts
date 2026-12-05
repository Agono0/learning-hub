/**
 * Semantics for widget groups (DSG-301).
 *
 * Each widget is a labelled region with a heading, its data is readable as text, and changing values
 * are announced only when the user asks for live updates. Charts and gauges carry a text summary and
 * a table alternative; progress exposes min, max and value; a timer updates its text at most once a
 * second; decorative shapes are hidden from assistive technology; an empty widget reads as empty
 * rather than blank; and numbers are read with their unit.
 *
 * AS-BUILT: `../a11y/wcag.ts` owns the live-region queue and the contrast thresholds. This module
 * owns what a widget exposes, not how it is announced.
 */

export type WidgetKind =
  'chart' | 'gauge' | 'progress' | 'timer' | 'text' | 'list' | 'table' | 'unknown'

/** Widget registration gains this block (spec data line). */
export interface WidgetA11yRegistration {
  /** Catalog key for the widget title; the label comes from the translated title, never a literal. */
  labelKey: string
  tableFallback?: boolean
  liveDefault?: boolean
}

export interface WidgetSemantics {
  role: 'section'
  /** True when the title is a real heading at level 2 under the page heading (rule 1). */
  headingLevel: 2
  labelKey: string
  /** Polite live region, off unless the user turned announcements on for this widget (rule 4). */
  live: 'off' | 'polite'
  /** True when decorative children must be hidden from assistive technology (rule 5). */
  hidesDecorations: true
  /** Text the widget exposes when it has no data, so it reads as empty, not blank (rule 6). */
  emptySentenceKey: string
}

/** A widget's accessible name comes from its translated title (acceptance 1). */
export function widgetSemantics(
  registration: WidgetA11yRegistration,
  options: { liveEnabled: boolean },
): WidgetSemantics {
  return {
    role: 'section',
    headingLevel: 2,
    labelKey: registration.labelKey,
    live: options.liveEnabled ? 'polite' : 'off',
    hidesDecorations: true,
    emptySentenceKey: 'widget.empty',
  }
}

export interface ProgressSemantics {
  role: 'progressbar'
  min: number
  max: number
  value: number
  /** Percentage for the visible label, rounded for speech. */
  valueText: string
}

/** Progress exposes min, max and value rather than a bare bar (rule 3). */
export function progressSemantics(value: number, max = 100, min = 0): ProgressSemantics {
  const clamped = Math.min(max, Math.max(min, value))
  return {
    role: 'progressbar',
    min,
    max,
    value: clamped,
    valueText: `${Math.round((clamped / (max || 1)) * 100)}%`,
  }
}

/** A timer's remaining time is text updated at most once per second (rule 3). */
export function timerAnnouncementIntervalMs(): number {
  return 1000
}

/** Remaining time as speech-ready text, never a ticking number faster than once a second. */
export function timerText(remainingSeconds: number): string {
  const total = Math.max(0, Math.round(remainingSeconds))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return minutes > 0 ? `${minutes} min ${seconds} s` : `${seconds} s`
}

export interface TableFallback {
  /** True when the widget needs a table alternative and has one. */
  available: boolean
  /** True when the control must be shown in the widget menu. */
  showControl: boolean
  captionKey: string
}

/** A chart or gauge offers "View as table", and the table is a real table with a caption (rule 2). */
export function tableFallback(
  kind: WidgetKind,
  registration: WidgetA11yRegistration,
): TableFallback {
  const needs = kind === 'chart' || kind === 'gauge'
  const available = needs && registration.tableFallback === true
  return { available, showControl: needs, captionKey: `${registration.labelKey}.caption` }
}

/** Decorative children (sparklines, icons beside text, background shapes) are hidden (rule 5). */
export function isDecorative(role: 'sparkline' | 'icon' | 'background' | 'data'): boolean {
  return role !== 'data'
}

/** Numbers are read with their unit: "12 cards due", not "12" (rule 7). */
export function spokenValue(value: string, unitKey: string | null): string {
  return unitKey ? `${value} ${unitKey}` : value
}

/** An empty widget exposes a sentence, not an empty region (rule 6). */
export function emptyWidgetSentence(key = 'widget.empty'): {
  sentenceKey: string
  exposesRegion: false
} {
  return { sentenceKey: key, exposesRegion: false }
}

/** Live announcements are opt in per widget and polite by default when on (rule 4). */
export function liveRegionSetting(input: {
  liveDefault?: boolean
  userChoice?: boolean
}): 'off' | 'polite' {
  if (input.userChoice !== undefined) return input.userChoice ? 'polite' : 'off'
  return input.liveDefault === true ? 'polite' : 'off'
}
