import { describe, expect, it } from 'vitest'
import {
  BOOKMARK_COLORS,
  BOOKMARK_NAME_MAX,
  colorLabelKey,
  defaultBookmarkName,
  foldForSearch,
  isBookmarkColor,
  normalizeBookmarkName,
  rememberColor,
  rememberedColor,
  searchBookmarks,
} from '../src/reading/bookmark-meta'
import { en } from '../src/i18n/catalogs/en'
import { ar } from '../src/i18n/catalogs/ar'

describe('bookmark names and colors (BMK-002)', () => {
  it('every color has a name, in both locales, so color is never the only signal', () => {
    expect(BOOKMARK_COLORS).toHaveLength(5)
    const keys = BOOKMARK_COLORS.map(colorLabelKey)
    expect(new Set(keys).size).toBe(5)
    for (const key of keys) {
      expect(en[key], key).toBeTruthy()
      expect(ar[key], key).toBeTruthy()
    }
  })

  it('keeps names at sixty characters or fewer, cut at a word', () => {
    const name = normalizeBookmarkName(`${'chapter '.repeat(12)}end`)
    expect(name).not.toBeNull()
    expect(name!.length).toBeLessThanOrEqual(BOOKMARK_NAME_MAX)
    expect(name!.endsWith('chapter')).toBe(true)
    expect(normalizeBookmarkName('   ')).toBeNull()
    expect(normalizeBookmarkName('  Two   spaces  ')).toBe('Two spaces')
  })

  it('defaults to the nearest heading, and the heading before wins a tie', () => {
    const outline = [
      { title: 'Opening', percent: 0 },
      { title: 'Middle', percent: 0.5 },
      { title: 'Closing', percent: 0.9 },
    ]
    expect(defaultBookmarkName(outline, 0.52)).toBe('Middle')
    expect(defaultBookmarkName(outline, 0.3)).toBe('Middle')
    // An exact tie belongs to the section the reader is inside, not the one they are approaching.
    expect(defaultBookmarkName(outline, 0.25)).toBe('Opening')
    expect(defaultBookmarkName(outline, 0.95)).toBe('Closing')
    expect(defaultBookmarkName([], 0.4)).toBeNull()
  })

  it('remembers the color per document', () => {
    const after = rememberColor({}, 7, 'amber')
    expect(rememberedColor(after, 7)).toBe('amber')
    expect(rememberedColor(after, 8)).toBeNull()
    expect(rememberedColor({ 7: 'chartreuse' }, 7)).toBeNull()
    expect(isBookmarkColor('violet')).toBe(true)
    expect(isBookmarkColor('chartreuse')).toBe(false)
  })

  it('finds a name written with diacritics from a query without them', () => {
    expect(foldForSearch('\u0645\u064f\u0642\u062f\u0651\u0645\u0629')).toBe(
      foldForSearch('\u0645\u0642\u062f\u0645\u0647'),
    )
    const list = [
      { name: '\u0645\u064f\u0642\u062f\u0651\u0645\u0629', excerpt: 'x' },
      { name: 'Chapter two', excerpt: 'y' },
    ]
    expect(searchBookmarks(list, '\u0645\u0642\u062f\u0645\u0647')).toHaveLength(1)
    expect(searchBookmarks(list, 'chapter')).toHaveLength(1)
    expect(searchBookmarks(list, '')).toHaveLength(2)
  })
})
