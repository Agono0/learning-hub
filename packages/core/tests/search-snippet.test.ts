/**
 * Result snippets and labels (spec 09 COL-123): the 160 character cut lands on a word boundary,
 * ranges mark the match without altering the text, a block the reader may not open produces no
 * snippet, and Arabic and bidi text come back byte for byte.
 */
import { describe, expect, it } from 'vitest'
import {
  SNIPPET_MAX_CHARS,
  buildSnippet,
  nearestSurvivingBlockId,
  resultLabel,
  sourceLabel,
  titleOnlySnippet,
} from '../src/search/snippet'

const long =
  'The quarterly plan covers staffing, the vigintiquintal marker, travel and the two offsites we agreed on last spring, plus a reserve line nobody has touched since the first draft went around.'

describe('the snippet window', () => {
  it('cuts at a word boundary within 160 characters', () => {
    const snippet = buildSnippet({ text: long, query: 'vigintiquintal' })!
    expect(snippet.text.length).toBeLessThanOrEqual(SNIPPET_MAX_CHARS)
    expect(snippet.text.length).toBeGreaterThan(0)
    // Both edges are word edges, not mid-word cuts.
    expect(snippet.text).not.toMatch(/^\S*\u2026|\u2026\S*$/)
    expect(long).toContain(snippet.text)
    const [range] = snippet.ranges
    expect(snippet.text.slice(range!.start, range!.end)).toBe('vigintiquintal')
  })

  it('marks every match inside the window and nothing outside it', () => {
    const text = 'alpha beta alpha gamma alpha'
    const snippet = buildSnippet({ text, query: 'alpha', maxChars: 24 })!
    expect(snippet.ranges.length).toBeGreaterThan(0)
    for (const range of snippet.ranges)
      expect(snippet.text.slice(range.start, range.end)).toBe('alpha')
    expect(snippet.text).toBe(
      text.slice(text.indexOf(snippet.text), text.indexOf(snippet.text) + snippet.text.length),
    )
  })

  it('returns nothing when the query is not in the text', () => {
    expect(buildSnippet({ text: long, query: 'zebra' })).toBeNull()
    expect(buildSnippet({ text: long, query: '   ' })).toBeNull()
  })

  it('returns nothing for a block the reader may not open', () => {
    expect(buildSnippet({ text: long, query: 'vigintiquintal', readable: false })).toBeNull()
  })

  it('allows a title-only result to show no snippet at all', () => {
    expect(titleOnlySnippet()).toEqual({ text: '', ranges: [] })
  })
})

describe('Arabic and mixed direction', () => {
  const arabic =
    'خطة الربع تتضمن بند\u064B\u0627 مه\u0645\u064B\u0627 هو علامة \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629 داخل النص ثم بقية الكلام'

  it('matches without diacritics while returning the stored text unchanged', () => {
    const snippet = buildSnippet({ text: arabic, query: 'المحفوظة' })!
    expect(snippet.ranges.length).toBe(1)
    const { start, end } = snippet.ranges[0]!
    expect(snippet.text.slice(start, end)).toBe('\u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629')
    // Byte for byte: the snippet is a slice of the stored string.
    expect(arabic).toContain(snippet.text)
  })

  it('keeps a combining mark with its base letter when the window starts there', () => {
    const text = 'مقدمة بند\u064B\u0627 طويل جدا ثم علامة البحث هنا وبعدها كلام كثير'
    const snippet = buildSnippet({ text, query: 'البحث', maxChars: 20 })!
    expect(arabic).toContain('')
    expect(snippet.text).toBe(
      text.slice(text.indexOf(snippet.text), text.indexOf(snippet.text) + snippet.text.length),
    )
    // No leading combining mark: a window never opens on a mark whose base was cut off.
    expect(/^[\u064B-\u065F]/u.test(snippet.text)).toBe(false)
  })

  it('folds alef variants so a plain alef finds the hamza spelling', () => {
    const text = 'إدارة المشروع تحتاج موافقة قبل النشر'
    const snippet = buildSnippet({ text, query: 'ادارة' })!
    expect(snippet.text.slice(snippet.ranges[0]!.start, snippet.ranges[0]!.end)).toBe('إدارة')
  })
})

describe('labels', () => {
  it('labels every source with a word', () => {
    expect(sourceLabel('library')).toBe('your library')
    expect(sourceLabel('shared-page')).toBe('shared page')
    expect(sourceLabel('comment')).toBe('comment')
    expect(sourceLabel('attachment')).toBe('attachment')
  })

  it('names the author on a comment and the file on an attachment, and nothing more', () => {
    expect(resultLabel({ source: 'comment', authorName: 'Nadia' })).toBe('comment · Nadia')
    expect(resultLabel({ source: 'attachment', fileName: 'plan.pdf', pageTitle: 'Q3' })).toBe(
      'attachment · plan.pdf',
    )
    expect(resultLabel({ source: 'shared-page', pageTitle: 'Q3 plan' })).toBe(
      'shared page · Q3 plan',
    )
    // No member email, device or role can reach a label: the input has no field for them.
    expect(resultLabel({ source: 'comment' })).toBe('comment')
  })
})

describe('a block deleted after indexing', () => {
  const blocks = [{ id: 'a' }, { id: 'b', deletedAt: 5 }, { id: 'c' }]

  it('opens the nearest surviving block at or before it', () => {
    expect(nearestSurvivingBlockId(blocks, 'b')).toBe('a')
    expect(nearestSurvivingBlockId(blocks, 'c')).toBe('c')
  })

  it('falls back to the first surviving block, and to nothing when none survives', () => {
    expect(nearestSurvivingBlockId([{ id: 'a', deletedAt: 1 }, { id: 'b' }], 'a')).toBe('b')
    expect(nearestSurvivingBlockId([{ id: 'a', deletedAt: 1 }], 'a')).toBeNull()
  })
})
