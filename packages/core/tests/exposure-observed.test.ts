import { describe, expect, it } from 'vitest'
import {
  ARABIC_STOP_WORDS,
  COVERAGE_MIN_TOKENS,
  cardFrontMatchesToken,
  computeLexicalCoverage,
  countEncountersPerSourceDay,
  isEligibleForSrsPromotion,
  isSingleWordFront,
  tokenizeReport,
  tokenizeText,
} from '../src/exposure'

const known = (n: number) => new Set(Array.from({ length: n }, (_, i) => `w${i}`))
const tokens = (total: number, unknown: number) =>
  Array.from({ length: total }, (_, i) => (i < total - unknown ? 'w0' : `u${i}`))

describe('word splitting observed behaviour (18.76 EXL-001)', () => {
  it('english_example_tokens', () => {
    const out = tokenizeText("The cat's well-known don't 123 42nd U.S.A. café naïve")
    // u.s.a. is kept as a symbol term now, so it leads the list rather than
    // vanishing into three one letter pieces.
    expect(out).toEqual(['u.s.a.', "cat's", 'well-known', "don't", '42nd', 'café', 'naïve'])
  })

  it('arabic_with_marks_two_tokens', () => {
    // The marks are part of the word, so the old letter only filter no longer
    // cuts كَتَبَ into single letters and drops it.
    const out = tokenizeText('كَتَبَ الكتاب')
    expect(out).toHaveLength(2)
    expect(out[0]).toBe('كَتَبَ')
  })

  it('plain_arabic_five_tokens', () => {
    const out = tokenizeText('ذهب الولد إلى المدرسة صباحا و في')
    expect(out).toEqual(['ذهب', 'الولد', 'المدرسة', 'صباحا'])
    // في is a function word, so it goes by the stop list rather than by length.
    expect(ARABIC_STOP_WORDS.has('في')).toBe(true)
  })

  it('arabic_stop_list_drops_fi', () => {
    const out = tokenizeText('في البيت كتاب')
    expect(out).toEqual(['البيت', 'كتاب'])
  })

  it('a two letter Arabic content word survives the length rule', () => {
    expect(tokenizeText('يد')).toEqual(['يد'])
  })

  it('english_stop_keeps_say_get_go_one', () => {
    // say, get and one are no longer stop words. `go` is two letters, so it is
    // dropped by the Latin length rule rather than by the list, which the entry
    // does not change.
    expect(tokenizeText('They say you get one go at it')).toEqual(['say', 'get', 'one'])
    expect(tokenizeText('go')).toEqual([])
  })

  it('symbol_term_kept', () => {
    expect(tokenizeText('C++ and C# are languages')).toEqual(['c++', 'c#', 'are', 'languages'])
  })

  it('only_digits_dropped', () => {
    expect(tokenizeText('123 42 2026')).toEqual([])
  })

  it('no_stemming_books_book_distinct', () => {
    expect(tokenizeText('book books booked')).toEqual(['book', 'books', 'booked'])
  })

  it('empty_and_null_input_empty_list', () => {
    expect(tokenizeText('')).toEqual([])
    expect(tokenizeText(undefined as unknown as string)).toEqual([])
    expect(tokenizeReport('')).toEqual({ tokens: [], unsplitScript: false })
  })

  it('a Chinese sentence is split or reported as unsplit', () => {
    const report = tokenizeReport('我喜欢学习中文')
    // Either the platform segmenter split it, or the report says it could not.
    expect(report.unsplitScript === true || report.tokens.length > 1).toBe(true)
  })
})

describe('coverage zones observed behaviour (18.76 EXL-002)', () => {
  it('cut_points_94_95_98_99_of_100', () => {
    expect(computeLexicalCoverage(tokens(100, 6), known(94)).zone).toBe('frustration')
    expect(computeLexicalCoverage(tokens(100, 5), known(95)).zone).toBe('optimal')
    expect(computeLexicalCoverage(tokens(100, 2), known(98)).zone).toBe('optimal')
    expect(computeLexicalCoverage(tokens(100, 1), known(99)).zone).toBe('effortless')
  })

  it('cut_points_949_950_981_of_1000', () => {
    expect(computeLexicalCoverage(tokens(1000, 51), known(949)).coveragePercent).toBe(94.9)
    expect(computeLexicalCoverage(tokens(1000, 51), known(949)).zone).toBe('frustration')
    expect(computeLexicalCoverage(tokens(1000, 50), known(950)).coveragePercent).toBe(95)
    expect(computeLexicalCoverage(tokens(1000, 50), known(950)).zone).toBe('optimal')
    expect(computeLexicalCoverage(tokens(1000, 19), known(981)).coveragePercent).toBe(98.1)
    expect(computeLexicalCoverage(tokens(1000, 19), known(981)).zone).toBe('effortless')
  })

  it('empty_text_too_short', () => {
    const empty = computeLexicalCoverage([], new Set())
    expect(empty.zone).toBe('too_short')
    expect(empty.coveragePercent).toBe(100)
    expect(COVERAGE_MIN_TOKENS).toBe(100)
  })

  it('three_token_text_jumps_zone_today', () => {
    // Three tokens cannot have a zone at all any more, so the jump is gone.
    const three = computeLexicalCoverage(['a1', 'a2', 'a3'], new Set(['a1', 'a2']))
    expect(three.zone).toBe('too_short')
    expect(computeLexicalCoverage(tokens(100, 1), known(99)).zone).not.toBe('too_short')
  })

  it('unknown_tie_order_by_word', () => {
    const list = ['b', 'a', 'b', 'a', 'c']
    const coverage = computeLexicalCoverage(
      list.concat(Array.from({ length: 95 }, () => 'k')),
      new Set(['k']),
    )
    expect(coverage.unknownTokens.map((u) => u.token)).toEqual(['a', 'b', 'c'])
  })

  it('coverage_counts_repeats', () => {
    const repeated = ['k', 'k', 'k', 'x']
    const coverage = computeLexicalCoverage(
      repeated.concat(Array.from({ length: 96 }, () => 'k')),
      new Set(['k']),
    )
    expect(coverage.unknownTokens[0]).toEqual({ token: 'x', count: 1 })
    expect(coverage.coveragePercent).toBe(99)
  })

  it('the seen level is counted only when the learner turns it on', () => {
    const running = tokens(100, 4)
    const seen = new Set(['u96', 'u97', 'u98', 'u99'])
    expect(computeLexicalCoverage(running, known(96)).coveragePercent).toBe(96)
    expect(
      computeLexicalCoverage(running, known(96), { seenTokens: seen, countSeen: true })
        .coveragePercent,
    ).toBe(100)
  })

  it('card_front_normalized_match', () => {
    expect(cardFrontMatchesToken('Hello!', 'hello')).toBe(true)
    expect(cardFrontMatchesToken('  كَتَبَ ', 'كتب')).toBe(false)
    expect(isSingleWordFront('Hello!')).toBe(true)
    expect(isSingleWordFront('good morning')).toBe(false)
  })
})

describe('promotion observed behaviour (18.76 EXL-003)', () => {
  const at = (iso: string, sourceId = 1, sourceType = 'reading') => ({
    createdAt: iso,
    sourceId,
    sourceType,
  })

  it('eligible_5_over_3_days', () => {
    expect(
      isEligibleForSrsPromotion([
        at('2026-11-01T10:00:00Z'),
        at('2026-11-01T14:00:00Z'),
        at('2026-11-03T09:00:00Z'),
        at('2026-11-05T18:00:00Z'),
        at('2026-11-05T20:00:00Z'),
      ]),
    ).toBe(true)
  })

  it('not_eligible_5_over_2_days', () => {
    expect(
      isEligibleForSrsPromotion([
        at('2026-11-01T10:00:00Z'),
        at('2026-11-01T14:00:00Z'),
        at('2026-11-01T16:00:00Z'),
        at('2026-11-02T09:00:00Z'),
        at('2026-11-02T20:00:00Z'),
      ]),
    ).toBe(false)
  })

  it('unparseable_time_rejected', () => {
    const bad = Array.from({ length: 5 }, () => ({ createdAt: 'not-a-date' }))
    expect(isEligibleForSrsPromotion(bad)).toBe(false)
    const mixed = [at('2026-11-01T10:00:00Z'), at('2026-11-02T10:00:00Z'), { createdAt: 'x' }]
    expect(isEligibleForSrsPromotion(mixed)).toBe(false)
  })

  it('local_day_boundary_one_day', () => {
    // 23:30 and 23:40 UTC on Jan 1 and 00:10, 00:20 and 00:30 UTC on Jan 2 are
    // two UTC days and one Cairo evening (UTC+2 means the offset is -120).
    const evening = [
      at('2026-01-01T23:30:00Z'),
      at('2026-01-01T23:40:00Z'),
      at('2026-01-02T00:10:00Z'),
      at('2026-01-02T00:20:00Z'),
      at('2026-01-02T00:30:00Z'),
    ]
    expect(isEligibleForSrsPromotion(evening)).toBe(false)
    expect(isEligibleForSrsPromotion(evening, 5, 3, { offsetMinutes: -120 })).toBe(false)
    // The boundary that decides it: three UTC days, two Cairo days.
    const boundary = [
      at('2026-01-01T22:30:00Z'),
      at('2026-01-01T23:30:00Z'),
      at('2026-01-02T10:00:00Z'),
      at('2026-01-02T11:00:00Z'),
      at('2026-01-03T12:00:00Z'),
    ]
    expect(isEligibleForSrsPromotion(boundary)).toBe(true)
    expect(isEligibleForSrsPromotion(boundary, 5, 3, { offsetMinutes: -120 })).toBe(false)
  })

  it('batch_one_encounter_per_source_and_day', () => {
    const repeats = Array.from({ length: 5 }, () => at('2026-11-01T10:00:00Z', 7))
    expect(countEncountersPerSourceDay(repeats)).toBe(1)
    expect(countEncountersPerSourceDay(repeats, { offsetMinutes: -120 })).toBe(1)
    const twoSources = [...repeats, at('2026-11-01T11:00:00Z', 8)]
    expect(countEncountersPerSourceDay(twoSources)).toBe(2)
    const bad = [{ createdAt: 'nope', sourceId: 1, sourceType: 'reading' }]
    expect(countEncountersPerSourceDay(bad)).toBe(0)
  })
})
