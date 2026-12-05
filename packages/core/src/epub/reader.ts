/**
 * The EPUB side of the reader (spec 18/04 RDG-001, RDG-002, RDG-003).
 *
 * The ingest already turns a spine into ordered chapters of clean text; this is what the reader does with
 * them: which chapter a position is in, how far through the book that is, and the typography a reader can
 * change without touching the file. A position is a chapter plus a fraction of that chapter, the same shape
 * the PDF reader uses for a page, so the two share the reading position table.
 */

export interface EbookChapter {
  id: string
  title: string
  content: string
}

export interface EbookPosition {
  /** Zero-based chapter index. */
  chapter: number
  /** How far into that chapter, 0 to 1. */
  fraction: number
}

export function clampEbookPosition(p: EbookPosition, chapterCount: number): EbookPosition {
  const last = Math.max(0, Math.trunc(chapterCount) - 1)
  const chapter = Math.min(last, Math.max(0, Math.trunc(p.chapter)))
  const fraction = Number.isFinite(p.fraction) ? Math.min(1, Math.max(0, p.fraction)) : 0
  return { chapter, fraction }
}

export function chapterAt(chapters: readonly EbookChapter[], index: number): EbookChapter | null {
  return chapters[Math.trunc(index)] ?? null
}

/** How far through the book a position is, by characters read, as a whole percent. */
export function ebookProgress(p: EbookPosition, chapters: readonly EbookChapter[]): number {
  const total = chapters.reduce((n, c) => n + c.content.length, 0)
  if (total === 0 || chapters.length === 0) return 0
  const at = clampEbookPosition(p, chapters.length)
  let read = 0
  for (let i = 0; i < at.chapter; i++) read += chapters[i]!.content.length
  read += chapters[at.chapter]!.content.length * at.fraction
  return Math.min(100, Math.max(1, Math.round((read / total) * 100)))
}

/** The chapter after this one, or null at the end. */
export function nextChapter(
  p: EbookPosition,
  chapters: readonly EbookChapter[],
): EbookPosition | null {
  const at = clampEbookPosition(p, chapters.length)
  if (at.chapter + 1 >= chapters.length) return null
  return { chapter: at.chapter + 1, fraction: 0 }
}

export function previousChapter(
  p: EbookPosition,
  chapters: readonly EbookChapter[],
): EbookPosition | null {
  const at = clampEbookPosition(p, chapters.length)
  if (at.chapter <= 0) return null
  return { chapter: at.chapter - 1, fraction: 0 }
}

/** The chapter list for a table of contents, with each chapter's share of the book. */
export interface ContentsEntry {
  index: number
  id: string
  title: string
  /** Share of the book this chapter is, 0 to 1. */
  share: number
}

export function contentsOf(chapters: readonly EbookChapter[]): ContentsEntry[] {
  const total = chapters.reduce((n, c) => n + c.content.length, 0)
  return chapters.map((c, index) => ({
    index,
    id: c.id,
    title: c.title.trim() === '' ? `Section ${index + 1}` : c.title.trim(),
    share: total === 0 ? 0 : c.content.length / total,
  }))
}

export type ReaderTheme = 'paper' | 'sepia' | 'night'

export interface Typography {
  /** 1 is the reader's own base size; the buttons step this, they do not set pixels. */
  fontScale: number
  lineHeight: number
  /** Line length in characters, which is what makes a paragraph readable. */
  measure: number
  theme: ReaderTheme
}

export const TYPOGRAPHY_LIMITS = {
  fontScale: { min: 0.8, max: 1.6, step: 0.1 },
  lineHeight: { min: 1.3, max: 2.2, step: 0.1 },
  measure: { min: 24, max: 60, step: 4 },
} as const

export const DEFAULT_TYPOGRAPHY: Typography = {
  fontScale: 1,
  lineHeight: 1.7,
  measure: 34,
  theme: 'paper',
}

const round1 = (n: number) => Math.round(n * 10) / 10

export function clampTypography(t: Typography): Typography {
  const clamp = (value: number, min: number, max: number, fallback: number) =>
    Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback
  return {
    fontScale: round1(
      clamp(t.fontScale, TYPOGRAPHY_LIMITS.fontScale.min, TYPOGRAPHY_LIMITS.fontScale.max, 1),
    ),
    lineHeight: round1(
      clamp(t.lineHeight, TYPOGRAPHY_LIMITS.lineHeight.min, TYPOGRAPHY_LIMITS.lineHeight.max, 1.7),
    ),
    measure: Math.round(
      clamp(t.measure, TYPOGRAPHY_LIMITS.measure.min, TYPOGRAPHY_LIMITS.measure.max, 34),
    ),
    theme: t.theme === 'sepia' || t.theme === 'night' ? t.theme : 'paper',
  }
}

/** Bigger or smaller text, one step, stopping at the limits. */
export function stepFontScale(t: Typography, direction: 1 | -1): Typography {
  return clampTypography({
    ...t,
    fontScale: round1(t.fontScale + direction * TYPOGRAPHY_LIMITS.fontScale.step),
  })
}

export function stepLineHeight(t: Typography, direction: 1 | -1): Typography {
  return clampTypography({
    ...t,
    lineHeight: round1(t.lineHeight + direction * TYPOGRAPHY_LIMITS.lineHeight.step),
  })
}

export function stepMeasure(t: Typography, direction: 1 | -1): Typography {
  return clampTypography({ ...t, measure: t.measure + direction * TYPOGRAPHY_LIMITS.measure.step })
}

/** The theme's colours, so the page and the text never disagree. */
export const THEME_COLORS: Record<ReaderTheme, { background: string; text: string }> = {
  paper: { background: '#ffffff', text: '#1b1b1f' },
  sepia: { background: '#f6ecd9', text: '#3a2f22' },
  night: { background: '#12131a', text: '#d9dae3' },
}

/**
 * Chapters of a book we only kept as text: the ingest writes one heading per spine item, so the stored
 * content still carries the chapter boundaries. A document with no heading is one chapter, and a heading
 * with no body under it is not a chapter of its own.
 */
export function chaptersFromMarkdown(content: string): EbookChapter[] {
  const lines = content.split('\n')
  const chapters: EbookChapter[] = []
  let title: string | null = null
  let body: string[] = []
  const push = () => {
    const text = body.join('\n').trim()
    if (text === '') return
    chapters.push({ id: `ch-${chapters.length + 1}`, title: title ?? '', content: text })
  }
  for (const line of lines) {
    const heading = /^#{1,2}\s+(.*\S)\s*$/.exec(line)
    if (heading) {
      push()
      title = heading[1]!.trim()
      body = []
      continue
    }
    body.push(line)
  }
  push()
  if (chapters.length === 0) {
    const text = content.trim()
    return text === '' ? [] : [{ id: 'ch-1', title: '', content: text }]
  }
  return chapters
}
