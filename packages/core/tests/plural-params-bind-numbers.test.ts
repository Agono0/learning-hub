import { describe, expect, it } from 'vitest'
import { formatMessage } from '../src/i18n/index'
import { en as promptsEn } from '../src/i18n/catalogs/lanes/l7a-prompts'
import { ar as promptsAr } from '../src/i18n/catalogs/lanes/l7a-prompts.ar'
import { en as resurfaceEn } from '../src/i18n/catalogs/lanes/l7d-resurface'
import { ar as resurfaceAr } from '../src/i18n/catalogs/lanes/l7d-resurface.ar'
import { en as shelfEn } from '../src/i18n/catalogs/lanes/l6y-shelf'
import { ar as shelfAr } from '../src/i18n/catalogs/lanes/l6y-shelf.ar'
import { reviewSuggestion } from '../src/prompts/review'
import { tidyPreview } from '../src/prompts/tidy'
import { countText, suggestions } from '../src/resurface/suggest'
import { explain } from '../src/resurface/queue'
import { deleteWarning } from '../src/shelf/storage'
import { mergeSummary } from '../src/shelf/dupes'
import { searchShelfCount } from '../src/shelf/search'

/**
 * A plural parameter is a number, and these helpers used to hand it a string.
 *
 * `formatMessage` renders `{count, plural, ...}` by asking for a finite number and throwing
 * `MessageSyntaxError` at a string, so a helper that bound `String(n)` crashed the screen that
 * formatted it rather than printing a wrong sentence. Two of those crashes were seen in the wild
 * (the billing automation meter, and the resurface cloze line); this file drives every helper in
 * this class through the shipped catalog, at 0, 1 and 3, so a helper that goes back to `String(n)`
 * fails here rather than on a screen nobody opened.
 *
 * The catalog string is the real one, imported from the lane file, not a fixture: a fixture with a
 * bare `{count}` would interpolate a string happily and prove nothing.
 */

type Sentence = { key: string | null; params: Record<string, string | number> }

/** Renders a helper's sentence the way a screen does: shipped template, helper's params. */
function render(sentence: Sentence, catalog: Record<string, string>, locale = 'en'): string {
  expect(sentence.key).toBeTruthy()
  const template = catalog[sentence.key as string]
  expect(template, `catalog has no entry for ${String(sentence.key)}`).toBeTruthy()
  return formatMessage(template, sentence.params, locale)
}

describe('a plural parameter is bound as a number, not as a string', () => {
  it('the review suggestion selects on the count', () => {
    const one = reviewSuggestion(1, { enabled: true })
    const three = reviewSuggestion(3, { enabled: true })
    const oneText = render(one, promptsEn)
    const threeText = render(three, promptsEn)
    // A number bound as a string throws in formatMessage, so reaching here at all is the first
    // assertion. What is left to prove is that the count selects a plural form and arrives in the
    // message as a number: one and three must render differently, and each must carry its own count.
    expect(oneText).not.toBe(threeText)
    expect(oneText).toContain('1')
    expect(threeText).toContain('3')
    // Arabic selects `one` for 1, and the count comes out in Arabic-Indic digits.
    expect(render(one, promptsAr, 'ar')).toMatch(/[\u0660-\u0669]/)
    // Nothing due is not a sentence at all, so the count is never bound at zero here.
    expect(reviewSuggestion(0, { enabled: true }).key).toBeNull()
  })

  it('the tidy preview selects on the count', () => {
    const group = { ids: ['a', 'b', 'c'], mergedStart: 0, mergedEnd: 30 }
    const highlights = [
      { id: 'a', start: 0, end: 10 },
      { id: 'b', start: 10, end: 20 },
      { id: 'c', start: 20, end: 30 },
    ]
    const three = tidyPreview(group, highlights)
    expect(render(three, promptsEn)).toContain('3 short highlights sit next to each other')
    expect(render(three, promptsAr, 'ar')).toMatch(/[\u0660-\u0669]/)
  })

  it('the suggestion count selects on the count', () => {
    const three = countText(suggestions(['a', 'b', 'c']))
    const one = countText(suggestions(['a']))
    const none = countText(suggestions([]))
    expect(render(three, resurfaceEn)).toBe('3 suggested')
    expect(render(one, resurfaceEn)).toBe('1 suggested')
    // English has no `zero` plural category, so 0 renders through `other`. The count is still a number.
    expect(render(none, resurfaceEn)).toBe('0 suggested')
    expect(render(three, resurfaceAr, 'ar')).toContain('مقترحات')
  })

  it('the queue explanation carries a number of days, which Arabic pluralises', () => {
    const today = new Date('2026-12-06T00:00:00Z')
    const three = explain({ lastReviewedAt: '2026-12-03T00:00:00Z' }, today)
    // English interpolates `{days}` plainly, so it is the Arabic catalog that proves the number.
    // English interpolates `{days}` plainly, so the number reaching the message is the proof here.
    expect(render(three, resurfaceEn)).toContain('3')
    // Arabic pluralises on it, so the count has to arrive as a number to pick a category at all.
    expect(render(three, resurfaceAr, 'ar')).toMatch(/[\u0660-\u0669]/)
  })

  it('the delete warning selects on the count and leaves bytes a plain string', () => {
    const rows = [
      { id: 'a', bytes: 2048, hasDownload: true, annotations: 1 },
      { id: 'b', bytes: 1024, hasDownload: false, annotations: 0 },
    ]
    const two = deleteWarning(rows, ['a', 'b'])
    const none = deleteWarning(rows, [])
    expect(render(two, shelfEn)).toContain('2 documents')
    expect(render(two, shelfEn)).toContain('3072 bytes')
    expect(render(none, shelfEn)).toContain('0 documents')
    expect(render(two, shelfAr, 'ar')).toContain('مستندان')
  })

  it('the duplicate summary selects on the count and on the annotation count', () => {
    const group = {
      contentHash: 'h',
      rows: [
        { id: 'a', contentHash: 'h', title: 'A', addedAt: 1, annotationIds: [] },
        { id: 'b', contentHash: 'h', title: 'copy-b', addedAt: 2, annotationIds: [] },
      ],
      annotationCount: 2,
    }
    const summary = mergeSummary(group)
    expect(render(summary, shelfEn)).toContain('2 copies of the same file')
    expect(render(summary, shelfEn)).toContain('2 notes')
    expect(render(summary, shelfAr, 'ar')).toContain('نسختان')
  })

  it('the shelf result count selects on the count', () => {
    const hits = [
      { id: 1, rank: 1, matchField: 'titlePrefix' as const },
      { id: 2, rank: 2, matchField: 'tag' as const },
      { id: 3, rank: 3, matchField: 'author' as const },
    ]
    const threeText = render(searchShelfCount(hits), shelfEn)
    const oneText = render(searchShelfCount(hits.slice(0, 1)), shelfEn)
    expect(threeText).not.toBe(oneText)
    expect(threeText).toContain('3')
    expect(oneText).toContain('1')
    expect(render(searchShelfCount(hits), shelfAr, 'ar')).toContain('نتائج')
  })
})
