/**
 * How a link reads in text (spec 05 KNW-640). Pure: the editor, the export path and a test resolve
 * the same text for the same link.
 *
 * Rules, all from KNW-640:
 *   - the modes are title, alias, custom text and card, and the default is title;
 *   - custom text is at most 120 characters and more is refused, not cut;
 *   - a renamed target updates title mode links only;
 *   - card mode shows an icon, the title and one line;
 *   - the mode belongs to the link, and switching it keeps the target;
 *   - plain markdown export writes the pipe form for custom text.
 *
 * The spec names `packages/editor/src/link-display.ts`; that package does not exist here, so this
 * lives with the other pure knowledge helpers in core.
 */

export const DISPLAY_MODES = ['title', 'alias', 'custom', 'card'] as const

export type DisplayMode = (typeof DISPLAY_MODES)[number]

export const DEFAULT_DISPLAY_MODE: DisplayMode = 'title'

export const CUSTOM_TEXT_MAX = 120

export interface LinkDisplay {
  mode: DisplayMode
  /** The alias of the target, used by alias mode. */
  alias: string
  /** The text the writer typed, used by custom mode. */
  customText: string
  /** Icon name for card mode; empty means the target's own icon. */
  icon: string
}

export interface LinkTarget {
  /** The page the link points at; switching a mode never changes it. */
  targetId: string
  /** The target's title right now. */
  title: string
  /** One line of the target, for card mode. */
  summary: string
  /** The target's icon, for card mode. */
  icon: string
}

export function isDisplayMode(value: string): value is DisplayMode {
  return (DISPLAY_MODES as readonly string[]).includes(value)
}

export function defaultDisplay(): LinkDisplay {
  return { mode: DEFAULT_DISPLAY_MODE, alias: '', customText: '', icon: '' }
}

/** Rule 7: the mode changes, the link's target does not. */
export function setMode(display: LinkDisplay, mode: DisplayMode): LinkDisplay {
  return { ...display, mode }
}

export interface CustomTextResult {
  ok: boolean
  display: LinkDisplay
  /** Why it was refused: too long, or empty after trimming. */
  reason: 'too-long' | 'empty' | null
}

/** Rule 3: at most 120 characters, refused with a reason rather than silently truncated. */
export function setCustomText(display: LinkDisplay, text: string): CustomTextResult {
  const trimmed = text.trim()
  if (trimmed.length === 0) return { ok: false, display, reason: 'empty' }
  if ([...trimmed].length > CUSTOM_TEXT_MAX) return { ok: false, display, reason: 'too-long' }
  return { ok: true, display: { ...display, mode: 'custom', customText: trimmed }, reason: null }
}

/** The text a link shows, which is the whole of rules 1, 2 and 5 for the inline case. */
export function displayText(display: LinkDisplay, target: LinkTarget): string {
  switch (display.mode) {
    case 'alias':
      return display.alias || target.title
    case 'custom':
      return display.customText || target.title
    case 'card':
      return target.title
    default:
      return target.title
  }
}

/** Rule 5: the three parts a card mode link draws. */
export function cardParts(
  display: LinkDisplay,
  target: LinkTarget,
): { icon: string; title: string; line: string } {
  return {
    icon: display.icon || target.icon,
    title: target.title,
    line: target.summary,
  }
}

/**
 * Rule 4: after a rename, a title mode link reads the new title, and an alias, custom or card link
 * keeps the text the writer chose. The target id is the same link throughout.
 */
export function afterRename(
  display: LinkDisplay,
  oldTarget: LinkTarget,
  newTarget: LinkTarget,
): string {
  if (display.mode === 'title') return newTarget.title
  if (display.mode === 'alias') return display.alias || newTarget.title
  if (display.mode === 'custom') return display.customText || newTarget.title
  return newTarget.title
}

/** Rule 8: the pipe form is how custom text survives a plain markdown export. */
export function toMarkdown(display: LinkDisplay, target: LinkTarget): string {
  if (display.mode === 'custom' && display.customText)
    return `[[${target.title}|${display.customText}]]`
  if (display.mode === 'alias' && display.alias) return `[[${target.title}|${display.alias}]]`
  return `[[${target.title}]]`
}

/** The catalog key for a mode's menu entry; no literal label is written in code. */
export function displayModeLabelKey(mode: DisplayMode): string {
  return `link.display.${mode}`
}

export function displayModeLabelKeys(): string[] {
  return DISPLAY_MODES.map(displayModeLabelKey)
}
