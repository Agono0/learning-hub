/**
 * Exam simulator answer policy and scoring (spec 24/04 ARE-041, ARE-042, ARE-043).
 */
import { describe, expect, it } from 'vitest'
import {
  effectivePolicy,
  earnedFraction,
  gradeTypedAnswer,
  normalizeArabicAnswer,
  scoreSection,
  validateScoringRule,
  type ScoringRule,
} from '../src/exam-sim'

const KITAB = '\u0643\u062A\u0627\u0628' // kitab
const KITAB_MARKED = '\u0643\u0650\u062A\u064E\u0627\u0628\u064C' // kitab with kasra, fatha, tanween
const MADRASA = '\u0645\u062F\u0631\u0633\u0629'
const MADRASAH = '\u0645\u062F\u0631\u0633\u0647'
const AHMAD_HAMZA = '\u0623\u062D\u0645\u062F'
const AHMAD_BARE = '\u0627\u062D\u0645\u062F'
const SHADDA_WORD = '\u0645\u064F\u062F\u064E\u0631\u0651\u0650\u0633' // mudarris with shadda
const NO_SHADDA = '\u0645\u064F\u062F\u064E\u0631\u0650\u0633'

describe('diacritics policy (ARE-041)', () => {
  it('strict keeps marks, ignore-diacritics drops them', () => {
    expect(normalizeArabicAnswer(KITAB_MARKED, 'strict')).toBe(KITAB_MARKED)
    expect(normalizeArabicAnswer(KITAB_MARKED, 'ignore-diacritics')).toBe(KITAB)
  })

  it('ignore-diacritics keeps hamza and teh marbuta, the hamza level folds them', () => {
    expect(normalizeArabicAnswer(AHMAD_HAMZA, 'ignore-diacritics')).toBe(AHMAD_HAMZA)
    expect(normalizeArabicAnswer(AHMAD_HAMZA, 'ignore-diacritics-and-hamza')).toBe(AHMAD_BARE)
    expect(normalizeArabicAnswer(MADRASA, 'ignore-diacritics-and-hamza')).toBe(MADRASAH)
  })

  it('tatweel, spaces and Arabic-Indic digits fold under every policy', () => {
    expect(normalizeArabicAnswer('\u0643\u0640\u0640\u062A\u0627\u0628', 'strict')).toBe(KITAB)
    expect(normalizeArabicAnswer('  \u0661\u0662   \u0663 ', 'strict')).toBe('12 3')
  })

  it('a meaning deck ignores a missing shadda and a vocalization deck marks it wrong', () => {
    const meaning = gradeTypedAnswer(NO_SHADDA, [SHADDA_WORD], 'ignore-diacritics', 'meaning')
    expect(meaning).toEqual({ correct: true, policyApplied: 'ignore-diacritics' })
    const vocal = gradeTypedAnswer(NO_SHADDA, [SHADDA_WORD], 'ignore-diacritics', 'vocalization')
    expect(vocal).toEqual({ correct: false, policyApplied: 'strict' })
  })

  it('mark tasks force strict even with a per-question override', () => {
    expect(effectivePolicy('ignore-diacritics', 'marks', 'ignore-diacritics')).toBe('strict')
    expect(effectivePolicy('strict', 'meaning', 'ignore-diacritics')).toBe('ignore-diacritics')
  })

  it('an empty answer is never correct, even against an empty accepted value', () => {
    expect(gradeTypedAnswer('   ', [''], 'ignore-diacritics').correct).toBe(false)
  })

  it('any accepted spelling matches', () => {
    expect(
      gradeTypedAnswer(AHMAD_BARE, ['x', AHMAD_HAMZA], 'ignore-diacritics-and-hamza').correct,
    ).toBe(true)
    expect(gradeTypedAnswer(AHMAD_BARE, [AHMAD_HAMZA], 'ignore-diacritics').correct).toBe(false)
  })
})

const rule: ScoringRule = { pointsPerQuestion: 1, negativeFraction: 0.25, partialCredit: 'none' }
const right = { answered: true, correctParts: 1, totalParts: 1 }
const wrong = { answered: true, correctParts: 0, totalParts: 1 }
const blank = { answered: false, correctParts: 0, totalParts: 1 }

describe('negative marking (ARE-042)', () => {
  it('shows gross, deductions and final', () => {
    expect(scoreSection([right, right, wrong, wrong, blank], rule)).toEqual({
      gross: 2,
      deductions: 0.5,
      final: 1.5,
    })
  })

  it('unanswered questions never subtract', () => {
    expect(scoreSection([blank, blank], rule)).toEqual({ gross: 0, deductions: 0, final: 0 })
  })

  it('a section with every answer wrong lands exactly at zero', () => {
    const s = scoreSection([wrong, wrong, wrong], rule)
    expect(s.final).toBe(0)
    expect(s.deductions).toBe(0)
  })

  it('a section never goes below zero when wrong answers follow right ones', () => {
    const s = scoreSection([right, wrong, wrong, wrong, wrong, wrong], {
      ...rule,
      negativeFraction: 0.5,
    })
    expect(s.final).toBe(0)
    expect(s.deductions).toBe(1)
  })

  it('rejects a fraction of 1, a negative one and a zero point value', () => {
    expect(validateScoringRule({ ...rule, negativeFraction: 1 })).toMatch(/negativeFraction/)
    expect(validateScoringRule({ ...rule, negativeFraction: -0.1 })).toMatch(/negativeFraction/)
    expect(validateScoringRule({ ...rule, pointsPerQuestion: 0 })).toMatch(/pointsPerQuestion/)
    expect(() => scoreSection([right], { ...rule, negativeFraction: 1 })).toThrow()
  })
})

describe('partial credit (ARE-043)', () => {
  const part = (c: number) => ({ answered: true, correctParts: c, totalParts: 5 })

  it('a 5 pair matching with 4 correct earns 0.8 per part and 0 all or nothing', () => {
    expect(earnedFraction(part(4), { ...rule, partialCredit: 'per_part' })).toBe(0.8)
    expect(earnedFraction(part(4), rule)).toBe(0)
  })

  it('negative marking never applies to a partly right answer', () => {
    const per = { ...rule, partialCredit: 'per_part' as const }
    expect(scoreSection([part(4)], per)).toEqual({ gross: 0.8, deductions: 0, final: 0.8 })
  })

  it('an all or nothing partly right answer is fully wrong and is deducted', () => {
    expect(scoreSection([part(4)], rule)).toEqual({ gross: 0, deductions: 0, final: 0 })
  })

  it('thirds do not drift', () => {
    const per = { ...rule, partialCredit: 'per_part' as const, negativeFraction: 0 }
    const three = { answered: true, correctParts: 1, totalParts: 3 }
    expect(scoreSection([three, three, three], per).final).toBe(1)
  })

  it('correct parts are clamped to the part count', () => {
    expect(earnedFraction({ answered: true, correctParts: 9, totalParts: 3 }, rule)).toBe(1)
  })
})

import { assembleSection, examSeededRandom, type PoolCard } from '../src/exam-sim'

const mk = (type: string, n: number, from: number): PoolCard[] =>
  Array.from({ length: n }, (_, i) => ({ id: from + i, type }))

describe('assembly (ARE-010, ARE-012)', () => {
  const pool = [...mk('choice', 40, 1), ...mk('typed', 40, 101), ...mk('matching', 3, 201)]

  it('a 70/30 mix on 20 questions assembles 14 and 6', () => {
    const r = assembleSection(
      pool,
      {
        count: 20,
        mix: [
          { type: 'choice', weight: 70 },
          { type: 'typed', weight: 30 },
        ],
      },
      7,
    )
    expect(r.perType).toEqual({ choice: 14, typed: 6 })
    expect(r.cardIds).toHaveLength(20)
    expect(r.unfilled).toBe(0)
  })

  it('no card repeats inside one paper', () => {
    const r = assembleSection(
      pool,
      {
        count: 30,
        mix: [
          { type: 'choice', weight: 1 },
          { type: 'typed', weight: 1 },
        ],
      },
      3,
    )
    expect(new Set(r.cardIds).size).toBe(r.cardIds.length)
  })

  it('the same seed gives the same paper and another seed a different one', () => {
    const spec = { count: 10, mix: [{ type: 'choice', weight: 1 }] }
    const a = assembleSection(pool, spec, 11)
    expect(assembleSection(pool, spec, 11).cardIds).toEqual(a.cardIds)
    expect(assembleSection(pool, spec, 12).cardIds).not.toEqual(a.cardIds)
  })

  it('a short type redistributes proportionally and reports the deficit', () => {
    const r = assembleSection(
      pool,
      {
        count: 20,
        mix: [
          { type: 'choice', weight: 1 },
          { type: 'typed', weight: 1 },
          { type: 'matching', weight: 2 },
        ],
      },
      5,
    )
    expect(r.deficits).toEqual({ matching: 7 })
    expect(r.cardIds).toHaveLength(20)
    expect(r.perType.matching).toBe(3)
    expect(r.unfilled).toBe(0)
  })

  it('a zero weight excludes a type that has cards', () => {
    const r = assembleSection(
      pool,
      {
        count: 10,
        mix: [
          { type: 'choice', weight: 1 },
          { type: 'typed', weight: 0 },
        ],
      },
      1,
    )
    expect(r.perType).toEqual({ choice: 10 })
  })

  it('pinned cards come first, once, and count toward their share', () => {
    const r = assembleSection(
      pool,
      {
        count: 10,
        mix: [
          { type: 'choice', weight: 1 },
          { type: 'typed', weight: 1 },
        ],
        pinnedCardIds: [101, 101, 5, 9999, 201],
      },
      2,
    )
    expect(r.cardIds.slice(0, 2)).toEqual([101, 5])
    expect(r.perType).toEqual({ typed: 5, choice: 5 })
  })

  it('reports unfilled questions when every allowed type runs out', () => {
    const r = assembleSection(
      mk('choice', 3, 1),
      { count: 8, mix: [{ type: 'choice', weight: 1 }] },
      1,
    )
    expect(r.cardIds).toHaveLength(3)
    expect(r.unfilled).toBe(5)
  })

  it('examSeededRandom stays in [0, 1) and repeats per seed', () => {
    const a = examSeededRandom(42)
    const b = examSeededRandom(42)
    for (let i = 0; i < 100; i++) {
      const v = a()
      expect(v).toBe(b())
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
})
