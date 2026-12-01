/** The EPUB reader model: position, progress, contents and typography (spec 18/04 RDG-001..003). */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_TYPOGRAPHY,
  THEME_COLORS,
  TYPOGRAPHY_LIMITS,
  chapterAt,
  chaptersFromMarkdown,
  clampEbookPosition,
  clampTypography,
  contentsOf,
  ebookProgress,
  nextChapter,
  previousChapter,
  stepFontScale,
  stepLineHeight,
  stepMeasure,
  type EbookChapter,
} from '../src/epub/reader'

const chapters: EbookChapter[] = [
  { id: 'c1', title: 'Opening', content: 'x'.repeat(100) },
  { id: 'c2', title: '  ', content: 'x'.repeat(300) },
  { id: 'c3', title: 'Ending', content: 'x'.repeat(100) },
]

describe('position', () => {
  it('clamps a position into the book', () => {
    expect(clampEbookPosition({ chapter: -1, fraction: -2 }, 3)).toEqual({
      chapter: 0,
      fraction: 0,
    })
    expect(clampEbookPosition({ chapter: 9, fraction: 3 }, 3)).toEqual({ chapter: 2, fraction: 1 })
    expect(clampEbookPosition({ chapter: 1.7, fraction: Number.NaN }, 3)).toEqual({
      chapter: 1,
      fraction: 0,
    })
  })

  it('finds the chapter and moves between them', () => {
    expect(chapterAt(chapters, 1)?.id).toBe('c2')
    expect(chapterAt(chapters, 5)).toBeNull()
    expect(nextChapter({ chapter: 0, fraction: 0.5 }, chapters)).toEqual({
      chapter: 1,
      fraction: 0,
    })
    expect(nextChapter({ chapter: 2, fraction: 0 }, chapters)).toBeNull()
    expect(previousChapter({ chapter: 2, fraction: 0.4 }, chapters)).toEqual({
      chapter: 1,
      fraction: 0,
    })
    expect(previousChapter({ chapter: 0, fraction: 0 }, chapters)).toBeNull()
  })
})

describe('progress', () => {
  it('counts characters read across the book', () => {
    expect(ebookProgress({ chapter: 0, fraction: 0 }, chapters)).toBe(1)
    expect(ebookProgress({ chapter: 1, fraction: 0 }, chapters)).toBe(20)
    expect(ebookProgress({ chapter: 1, fraction: 0.5 }, chapters)).toBe(50)
    expect(ebookProgress({ chapter: 2, fraction: 1 }, chapters)).toBe(100)
    expect(ebookProgress({ chapter: 0, fraction: 0 }, [])).toBe(0)
  })
})

describe('contents', () => {
  it('names an untitled chapter by its place and gives each its share', () => {
    const entries = contentsOf(chapters)
    expect(entries.map((e) => e.title)).toEqual(['Opening', 'Section 2', 'Ending'])
    expect(entries[1]!.share).toBeCloseTo(0.6)
    expect(entries.map((e) => e.index)).toEqual([0, 1, 2])
  })
})

describe('typography', () => {
  it('starts at a readable default and clamps what a stored setting cannot have', () => {
    expect(clampTypography(DEFAULT_TYPOGRAPHY)).toEqual(DEFAULT_TYPOGRAPHY)
    expect(
      clampTypography({ ...DEFAULT_TYPOGRAPHY, fontScale: 9, measure: 2, theme: 'x' as never }),
    ).toEqual({
      fontScale: TYPOGRAPHY_LIMITS.fontScale.max,
      lineHeight: DEFAULT_TYPOGRAPHY.lineHeight,
      measure: TYPOGRAPHY_LIMITS.measure.min,
      theme: 'paper',
    })
    expect(clampTypography({ ...DEFAULT_TYPOGRAPHY, fontScale: Number.NaN }).fontScale).toBe(1)
  })

  it('steps text size, line height and line length, stopping at the limits', () => {
    expect(stepFontScale(DEFAULT_TYPOGRAPHY, 1).fontScale).toBe(1.1)
    expect(stepFontScale(DEFAULT_TYPOGRAPHY, -1).fontScale).toBe(0.9)
    expect(stepFontScale({ ...DEFAULT_TYPOGRAPHY, fontScale: 1.6 }, 1).fontScale).toBe(1.6)
    expect(stepLineHeight(DEFAULT_TYPOGRAPHY, 1).lineHeight).toBe(1.8)
    expect(stepMeasure(DEFAULT_TYPOGRAPHY, 1).measure).toBe(38)
    expect(stepMeasure({ ...DEFAULT_TYPOGRAPHY, measure: 24 }, -1).measure).toBe(24)
  })

  it('gives each theme a page and a text colour that differ', () => {
    for (const colors of Object.values(THEME_COLORS))
      expect(colors.background).not.toBe(colors.text)
    expect(Object.keys(THEME_COLORS)).toEqual(['paper', 'sepia', 'night'])
  })
})

describe('chapters from stored text', () => {
  it('splits on the headings the ingest wrote', () => {
    const content = '# One\nFirst body.\n# Two\nSecond body.\nmore.'
    const out = chaptersFromMarkdown(content)
    expect(out.map((c) => c.title)).toEqual(['One', 'Two'])
    expect(out[1]!.content).toBe('Second body.\nmore.')
    expect(out.map((c) => c.id)).toEqual(['ch-1', 'ch-2'])
  })

  it('treats text with no heading as one chapter', () => {
    const out = chaptersFromMarkdown('Just a body with no heading.')
    expect(out).toHaveLength(1)
    expect(out[0]!.title).toBe('')
    expect(out[0]!.content).toBe('Just a body with no heading.')
  })

  it('skips a heading with nothing under it and an empty document', () => {
    expect(chaptersFromMarkdown('# Empty\n# Real\nBody.').map((c) => c.title)).toEqual(['Real'])
    expect(chaptersFromMarkdown('   ')).toEqual([])
  })
})
