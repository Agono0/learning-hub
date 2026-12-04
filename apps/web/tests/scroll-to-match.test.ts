/**
 * Opening a result lands on the match (QRY-005 rule 9): the page looks for the same words the
 * engine looked for (quotes removed, one-letter words skipped), matches at a token start, and says
 * "Match not shown on this page" when it finds nothing.
 */
import { describe, expect, it } from 'vitest'
import { highlightTerms, splitOnTerms } from '@/lib/scroll-to-match'
import { en as wiringEn } from '@learning-hub/core/i18n/catalogs/lanes/wiring-S6-AE'
import { ar as wiringAr } from '@learning-hub/core/i18n/catalogs/lanes/wiring-S6-AE.ar'

describe('the words a page looks for', () => {
  it('removes quotes as the engine removes them', () => {
    expect(highlightTerms('"exact phrase" other')).toEqual(['exact', 'phrase', 'other'])
  })

  it('skips one-letter words and caps the list', () => {
    expect(highlightTerms('a cat')).toEqual(['cat'])
    expect(highlightTerms('one two three four five six seven eight')).toHaveLength(6)
  })

  it('has nothing to look for in an empty query', () => {
    expect(highlightTerms('   ')).toEqual([])
  })
})

describe('marking the match on the opened page', () => {
  it('does not light up the inside of a longer word', () => {
    const parts = splitOnTerms('the concatenate helper and the cat', ['cat'])
    expect(parts.filter((p) => p.hit).map((p) => p.text)).toEqual(['cat'])
  })

  it('marks a word that starts with the term, as the engine matches prefixes', () => {
    const parts = splitOnTerms('catalogue of cats', ['cat'])
    expect(parts.filter((p) => p.hit).map((p) => p.text)).toEqual(['catalogue', 'cats'])
  })

  it('puts the text back together unchanged', () => {
    const text = 'Alpha beta ALPHA gamma'
    expect(
      splitOnTerms(text, ['alpha'])
        .map((p) => p.text)
        .join(''),
    ).toBe(text)
    expect(splitOnTerms(text, ['alpha']).filter((p) => p.hit)).toHaveLength(2)
  })

  it('finds Arabic words without breaking their marks', () => {
    const parts = splitOnTerms('علامة مهمة داخل النص', ['علامة'])
    expect(parts.filter((p) => p.hit).map((p) => p.text)).toEqual(['علامة'])
  })

  it('has the notice the page shows when it cannot find the match', () => {
    expect(wiringEn['qry.scrollToMatch.notShown']).toBe('Match not shown on this page')
    expect(wiringAr['qry.scrollToMatch.notShown']).toBeTruthy()
  })
})
