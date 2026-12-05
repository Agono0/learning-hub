/**
 * @file pretesting-edges.test.ts
 * @description Whole-word why detection, the anagram that must differ from its word,
 * and substring grading that no longer accepts one letter (spec 19.64: PLN-565, PLN-566).
 */

import { describe, expect, it } from 'vitest'
import {
  buildPretestQuestion,
  gradeGuess,
  pickPretestKind,
  pretestRelatedness,
} from '../src/pretesting/index'

describe('why detection', () => {
  it('does not treat a word that merely contains why as a why question', () => {
    expect(pickPretestKind('Somewhere in the chapter this appears', 'consolidation')).not.toBe(
      'inferential_why',
    )
  })

  it('picks the why question for an Arabic why prompt', () => {
    expect(pickPretestKind('لماذا يساعد النوم الذاكرة؟', 'النوم')).toBe('inferential_why')
  })

  it('picks direct retrieval for an Arabic definition prompt', () => {
    expect(pickPretestKind('عرّف المصطلح', 'النوم العميق')).toBe('direct_retrieval')
  })

  it('still picks the why question when why stands alone', () => {
    expect(pickPretestKind('Why does sleep help memory?', 'consolidation')).toBe('inferential_why')
    expect(pickPretestKind('why', 'consolidation')).toBe('inferential_why')
  })
})

describe('anagram questions', () => {
  it('never shows the answer as its own scramble', () => {
    for (const word of ['memory', 'study', 'consolidation']) {
      const { kind, question } = buildPretestQuestion('Define the term', word)
      expect(kind).toBe('anagram_generation')
      expect(question).not.toContain(word.toUpperCase())
    }
  })

  it('does not offer a scramble for a word with no distinct letters', () => {
    const { kind, question } = buildPretestQuestion('Define the term', 'zzzzz')
    expect(kind).not.toBe('anagram_generation')
    expect(question).not.toContain('ZZZZZ')
  })

  it('is the same scramble every time', () => {
    const a = buildPretestQuestion('Define the term', 'consolidation')
    const b = buildPretestQuestion('Define the term', 'consolidation')
    expect(a.question).toBe(b.question)
  })
})

describe('substring grading', () => {
  it('refuses a single letter of a long target', () => {
    expect(gradeGuess('e', 'consolidation')).toBe(false)
    expect(gradeGuess('on', 'consolidation')).toBe(false)
  })

  it('still credits a real share of the target', () => {
    expect(gradeGuess('consolid', 'consolidation')).toBe(true)
    expect(gradeGuess('consolidation', 'consolidation')).toBe(true)
  })

  it('keeps the word overlap path for long multi-word targets', () => {
    const target = 'the hippocampus consolidates declarative memory during sleep'
    expect(gradeGuess('hippocampus consolidates declarative memory during sleep', target)).toBe(
      true,
    )
  })

  it('refuses an empty guess', () => {
    expect(gradeGuess('   ', 'consolidation')).toBe(false)
  })
})

describe('relatedness with Arabic text', () => {
  it('finds shared Arabic words instead of dropping them', () => {
    const score = pretestRelatedness('لماذا يساعد النوم الذاكرة', 'النوم يقوي الذاكرة')
    expect(score).toBeGreaterThan(0)
  })

  it('is zero when nothing is shared', () => {
    expect(pretestRelatedness('لماذا يساعد النوم الذاكرة', 'التمرين البدني يقوي العضلات')).toBe(0)
  })
})
