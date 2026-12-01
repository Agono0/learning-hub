/**
 * Editor preferences (spec 02.05 BLK-110).
 *
 * One settings section holds every editing preference. Width, text size,
 * font, line spacing, spellcheck, the auto-format toggles per rule family and
 * vim mode all have a documented default: width narrow, size default, font
 * system, spacing default, spellcheck on, every auto-format family on, vim
 * off. Width and font are per page; everything else is per user. Unknown keys
 * in the stored JSON are preserved on write, so a newer client does not strip
 * them, and a malformed blob falls back to the defaults with one local
 * warning while the editor still opens.
 *
 * Pure: no storage.
 */

export const BLOCK_WIDTHS = ['narrow', 'wide', 'full'] as const
export const TEXT_SIZES = ['small', 'default', 'large'] as const
export const FONTS = ['system', 'serif', 'mono'] as const
export const LINE_SPACINGS = ['compact', 'default', 'relaxed'] as const

export type BlockWidth = (typeof BLOCK_WIDTHS)[number]
export type TextSize = (typeof TEXT_SIZES)[number]
export type FontFamily = (typeof FONTS)[number]
export type LineSpacing = (typeof LINE_SPACINGS)[number]

export interface EditorPrefs {
  width: BlockWidth
  textSize: TextSize
  font: FontFamily
  lineSpacing: LineSpacing
  spellcheck: boolean
  autoformat: Record<string, boolean>
  vimMode: boolean
}

export const DEFAULT_EDITOR_PREFS: Readonly<EditorPrefs> = {
  width: 'narrow',
  textSize: 'default',
  font: 'system',
  lineSpacing: 'default',
  spellcheck: true,
  autoformat: {},
  vimMode: false,
}

/** Width and font live on the page; everything else is per user. */
export const PAGE_SCOPED: readonly (keyof EditorPrefs)[] = ['width', 'font']

export interface PrefsRead {
  prefs: EditorPrefs
  unknown: Record<string, unknown>
  malformed: boolean
}

const pick = <T extends string>(list: readonly T[], value: unknown, fallback: T): T =>
  typeof value === 'string' && (list as readonly string[]).includes(value) ? (value as T) : fallback

/** Reads a stored blob: known keys validate, unknown keys are kept, a bad blob falls back to defaults. */
export function readPrefs(raw: string | null | undefined): PrefsRead {
  if (raw === null || raw === undefined || raw.trim() === '')
    return { prefs: { ...DEFAULT_EDITOR_PREFS }, unknown: {}, malformed: false }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { prefs: { ...DEFAULT_EDITOR_PREFS }, unknown: {}, malformed: true }
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { prefs: { ...DEFAULT_EDITOR_PREFS }, unknown: {}, malformed: true }
  }
  const obj = parsed as Record<string, unknown>
  const known = new Set(Object.keys(DEFAULT_EDITOR_PREFS))
  const unknown: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj)) if (!known.has(k)) unknown[k] = v
  const autoformat =
    typeof obj.autoformat === 'object' && obj.autoformat !== null
      ? (obj.autoformat as Record<string, boolean>)
      : {}
  return {
    prefs: {
      width: pick(BLOCK_WIDTHS, obj.width, DEFAULT_EDITOR_PREFS.width),
      textSize: pick(TEXT_SIZES, obj.textSize, DEFAULT_EDITOR_PREFS.textSize),
      font: pick(FONTS, obj.font, DEFAULT_EDITOR_PREFS.font),
      lineSpacing: pick(LINE_SPACINGS, obj.lineSpacing, DEFAULT_EDITOR_PREFS.lineSpacing),
      spellcheck:
        typeof obj.spellcheck === 'boolean' ? obj.spellcheck : DEFAULT_EDITOR_PREFS.spellcheck,
      autoformat,
      vimMode: typeof obj.vimMode === 'boolean' ? obj.vimMode : DEFAULT_EDITOR_PREFS.vimMode,
    },
    unknown,
    malformed: false,
  }
}

/** Writes the blob back with the unknown keys intact. */
export function writePrefs(prefs: EditorPrefs, unknown: Record<string, unknown> = {}): string {
  return JSON.stringify({ ...unknown, ...prefs })
}

/** A per-user change applies to open editors without a reload, so the caller gets the merged view. */
export function mergePrefs(
  user: EditorPrefs,
  page: Partial<Pick<EditorPrefs, 'width' | 'font'>>,
): EditorPrefs {
  return { ...user, ...page }
}
