/**
 * Callout presentation metadata and the `> [!kind] Title` first-line grammar (PR-A, lane IDE).
 *
 * The block model stores callouts with a `kind` prop and round-trips them through
 * `> [!kind]` (blocks/markdown.ts). Obsidian also allows a custom title on the same
 * line: `> [!warning] Read this first`. This module is the single place that knows
 * the kind metadata (icon, tone, i18n key) and parses that first line, so the editor
 * core and the callout renderer never duplicate the grammar.
 */
import { CALLOUT_KINDS, type CalloutKind } from './specs'

export interface CalloutKindMeta {
  /** lucide-react component name for the header icon. */
  icon:
    | 'StickyNote'
    | 'Info'
    | 'Lightbulb'
    | 'TriangleAlert'
    | 'OctagonAlert'
    | 'CircleHelp'
    | 'Quote'
    | 'CircleCheck'
  /** Kit tone (the BADGE_TONE keys in apps/web/src/ui/Feedback.tsx). */
  tone: 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'violet' | 'cyan'
  /** i18n catalog key for the kind label. */
  labelKey: `editor.render.callout.${CalloutKind}`
}

export const CALLOUT_KIND_META: Record<CalloutKind, CalloutKindMeta> = {
  note: { icon: 'StickyNote', tone: 'neutral', labelKey: 'editor.render.callout.note' },
  info: { icon: 'Info', tone: 'cyan', labelKey: 'editor.render.callout.info' },
  tip: { icon: 'Lightbulb', tone: 'success', labelKey: 'editor.render.callout.tip' },
  warning: { icon: 'TriangleAlert', tone: 'warning', labelKey: 'editor.render.callout.warning' },
  danger: { icon: 'OctagonAlert', tone: 'danger', labelKey: 'editor.render.callout.danger' },
  question: { icon: 'CircleHelp', tone: 'violet', labelKey: 'editor.render.callout.question' },
  quote: { icon: 'Quote', tone: 'neutral', labelKey: 'editor.render.callout.quote' },
  success: { icon: 'CircleCheck', tone: 'success', labelKey: 'editor.render.callout.success' },
}

export interface ParsedCalloutFirstLine {
  /** The matched kind, or 'note' when the bracket holds an unknown word. */
  kind: CalloutKind
  /** The raw bracket word lowercased, so an unknown kind stays visible. */
  rawKind: string
  /** True when the bracket word is one of CALLOUT_KINDS. */
  known: boolean
  /** The custom title after the marker, '' when absent. */
  title: string
}

/**
 * Parse the first content line of a quote group (`> ` already stripped) as a callout
 * marker, e.g. `[!warning] Read this` or just `[!note]`. Returns null when the line
 * does not start with a `[!word]` marker at all (a plain quote).
 */
export function parseCalloutFirstLine(line: string): ParsedCalloutFirstLine | null {
  const m = /^\[!([\w-]+)\][ \t]?(.*)$/.exec(line)
  if (!m) return null
  const rawKind = m[1].toLowerCase()
  const known = (CALLOUT_KINDS as readonly string[]).includes(rawKind)
  return {
    kind: (known ? rawKind : 'note') as CalloutKind,
    rawKind,
    known,
    title: m[2] ?? '',
  }
}

/** Every key the callout renderer needs in the i18n catalogs. */
export const CALLOUT_LABEL_KEYS: readonly string[] = CALLOUT_KINDS.map(
  (k) => `editor.render.callout.${k}`,
)
