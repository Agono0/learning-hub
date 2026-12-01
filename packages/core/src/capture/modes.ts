/**
 * Clip modes and their fidelity contract (spec 17.01, CLP-002).
 *
 * Five modes, each with a stated contract so a person knows what will be kept before saving:
 * full article in reader view, simplified text, selection only, visible screenshot, bookmark
 * only. Full article keeps headings, lists, quotes, code blocks and image references (rule 1);
 * simplified drops images, tables and footnotes (rule 2); selection is disabled with a reason
 * when nothing is selected (rule 3); the screenshot covers the visible viewport at a device pixel
 * ratio capped at 2 and says so (rule 4); a bookmark saves title, URL, site name and description
 * (rule 5).
 *
 * The extraction itself lives in `packages/core/src/ingest.ts`; this module owns the contract,
 * the preview shape and the refusals, and stays pure so a test drives it with no browser.
 */

export type ClipMode = 'article' | 'simplified' | 'selection' | 'screenshot' | 'bookmark'

export const CLIP_MODES: readonly ClipMode[] = [
  'article',
  'simplified',
  'selection',
  'screenshot',
  'bookmark',
]

export interface ModeContract {
  keeps: readonly string[]
  drops: readonly string[]
  /** A line the preview shows when the mode needs one (rule 4). */
  note: 'visible-area-only' | null
}

export function modeContract(mode: ClipMode): ModeContract {
  switch (mode) {
    case 'article':
      return {
        keeps: ['headings', 'lists', 'quotes', 'code-blocks', 'image-references'],
        drops: [],
        note: null,
      }
    case 'simplified':
      return {
        keeps: ['paragraphs', 'headings'],
        drops: ['images', 'tables', 'footnotes'],
        note: null,
      }
    case 'selection':
      return { keeps: ['selection'], drops: [], note: null }
    case 'screenshot':
      return { keeps: ['visible-viewport'], drops: ['text'], note: 'visible-area-only' }
    case 'bookmark':
      return { keeps: ['title', 'url', 'site-name', 'description'], drops: ['body'], note: null }
  }
}

/** CLP-002 rule 4: the screenshot never captures more than twice the CSS pixels. */
export const SCREENSHOT_MAX_DPR = 2

export function screenshotScale(devicePixelRatio: number): number {
  if (!Number.isFinite(devicePixelRatio) || devicePixelRatio <= 0) return 1
  return Math.min(devicePixelRatio, SCREENSHOT_MAX_DPR)
}

export interface ModeAvailability {
  available: boolean
  /** Set when the mode cannot be used, and shown next to the disabled row (rule 3). */
  reason: 'empty-selection' | null
}

/** CLP-002 rule 3: an empty selection disables selection mode with a reason. */
export function modeAvailability(mode: ClipMode, selectionText: string): ModeAvailability {
  if (mode !== 'selection') return { available: true, reason: null }
  return selectionText.trim() === ''
    ? { available: false, reason: 'empty-selection' }
    : { available: true, reason: null }
}

/** CLP-002 rule 3: an unavailable mode is never offered as if it worked. */
export function enabledModes(selectionText: string): readonly ClipMode[] {
  return CLIP_MODES.filter((mode) => modeAvailability(mode, selectionText).available)
}

export interface ClipPreview {
  /** The first lines of the result, as the popup shows them (UI line: first 20). */
  lines: readonly string[]
  wordCount: number
  truncated: boolean
  note: 'visible-area-only' | null
}

/** The preview shows the first twenty lines and a word count, whatever the mode. */
export const PREVIEW_LINES = 20

export function previewOf(mode: ClipMode, text: string): ClipPreview {
  const all = text.split('\n')
  const body = all.filter((line) => line.trim() !== '')
  const words = body
    .join(' ')
    .split(/\s+/)
    .filter((word) => word !== '')
  return {
    lines: all.slice(0, PREVIEW_LINES),
    wordCount: words.length,
    truncated: all.length > PREVIEW_LINES,
    note: modeContract(mode).note,
  }
}

/** CLP-002 rule 5: a bookmark carries exactly these four fields and no body. */
export interface BookmarkFields {
  title: string
  url: string
  siteName: string
  description: string
}

export function bookmarkOf(input: Partial<BookmarkFields>): BookmarkFields {
  return {
    title: (input.title ?? '').trim(),
    url: (input.url ?? '').trim(),
    siteName: (input.siteName ?? '').trim(),
    description: (input.description ?? '').trim(),
  }
}
