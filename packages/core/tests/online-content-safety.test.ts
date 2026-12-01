/** The free text filter, Arabic aware (MKT-040 row 6). */
import { describe, expect, it } from 'vitest'
import {
  BLOCKED_TERMS,
  REDACTION,
  filterContentSafetyText,
  findBlockedTerms,
  indexText,
  normalizeTerm,
} from '../src/online/content-safety'

describe('normalization', () => {
  it('folds alef, teh marbuta and alef maqsura the way the search normalizer does', () => {
    expect(normalizeTerm('أحتيال')).toBe(normalizeTerm('احتيال'))
    expect(normalizeTerm('مقرصنة')).toBe(normalizeTerm('مقرصنه'))
    expect(normalizeTerm('فىشينج')).toBe(normalizeTerm('فيشينج'))
  })

  it('drops diacritics and tatweel', () => {
    expect(normalizeTerm('سَـبـَام')).toBe(normalizeTerm('سبام'))
  })

  it('collapses a repeated letter so a stretched word still matches', () => {
    expect(normalizeTerm('scaaaam')).toBe('scam')
  })

  it('keeps an index map back to the original text', () => {
    const { text, origin } = indexText('a\u200Bb')
    expect(text).toBe('ab')
    expect(origin).toEqual([0, 2])
  })
})

describe('finding terms', () => {
  it('finds an English term', () => {
    const hits = findBlockedTerms('free scam pack')
    expect(hits).toHaveLength(1)
    expect(hits[0].category).toBe('scam')
    expect('free scam pack'.slice(hits[0].start, hits[0].end)).toBe('scam')
  })

  it('finds the Arabic spelling of the same category', () => {
    expect(findBlockedTerms('عرض احتيال')[0].category).toBe('scam')
    expect(findBlockedTerms('رابط تصيّد')[0].category).toBe('phishing')
    expect(findBlockedTerms('برنامج هاك')[0].category).toBe('hack')
  })

  it('finds a transliteration', () => {
    expect(findBlockedTerms('كراك للبرنامج')[0].category).toBe('warez')
  })

  it('sees through a zero width character used to break the word', () => {
    expect(findBlockedTerms('sc\u200Bam')[0].category).toBe('scam')
  })

  it('sees through diacritics and a stretched letter', () => {
    expect(findBlockedTerms('سَـبَام')[0].category).toBe('spam')
    expect(findBlockedTerms('scaaaaam')[0].category).toBe('scam')
  })

  it('leaves ordinary text alone', () => {
    expect(findBlockedTerms('مراجعة الفصل الثالث')).toEqual([])
    expect(findBlockedTerms('a calm theme for revision')).toEqual([])
  })
})

describe('filtering', () => {
  it('redacts and reports the category', () => {
    const result = filterContentSafetyText('this is a scam')
    expect(result.isClean).toBe(false)
    expect(result.clean).toBe(`this is a ${REDACTION}`)
    expect(result.categories).toEqual(['scam'])
  })

  it('redacts an Arabic term in place and keeps the rest of the sentence', () => {
    const result = filterContentSafetyText('هذا عرض احتيال واضح')
    expect(result.isClean).toBe(false)
    expect(result.clean).toContain(REDACTION)
    expect(result.clean).toContain('هذا عرض')
    expect(result.clean).not.toContain('احتيال')
  })

  it('redacts several hits without shifting the earlier spans', () => {
    const result = filterContentSafetyText('spam then scam')
    expect(result.clean).toBe(`${REDACTION} then ${REDACTION}`)
    expect(result.categories).toEqual(['spam', 'scam'])
  })

  it('passes clean text through unchanged', () => {
    const text = 'خطة مراجعة للامتحان'
    expect(filterContentSafetyText(text)).toEqual({ clean: text, isClean: true, categories: [] })
  })

  it('covers every category in both scripts', () => {
    for (const entry of BLOCKED_TERMS) {
      expect(entry.terms.some((term) => /[a-z]/i.test(term))).toBe(true)
      expect(entry.terms.some((term) => /[\u0600-\u06FF]/.test(term))).toBe(true)
    }
  })
})
