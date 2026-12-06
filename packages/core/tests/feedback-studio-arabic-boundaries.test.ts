/**
 * @file packages/core/tests/feedback-studio-arabic-boundaries.test.ts
 * @description FBS-101 rules 3, 4 and 8: every check reads whole words, and Arabic
 * feedback is classified and audited instead of matching nothing. FBS-103: a deck
 * request names the scenario ids it could not find.
 */
import { describe, expect, it } from 'vitest'
import {
  auditFeedbackAgainstShute,
  buildFeedbackDeck,
  CANONICAL_FEEDBACK_SCENARIOS,
  classifyFeedbackStatement,
  generateFeedbackFSRSCards,
} from '../src/feedback-studio'

const s = (text: string, id = 's1') => ({ id, text, timing: 'immediate' as const })
const status = (texts: string[], guideline: string) =>
  auditFeedbackAgainstShute(texts.map((t, i) => s(t, `s${i}`))).audits.find(
    (a) => a.guidelineId === guideline,
  )?.status

describe('Arabic classification', () => {
  it('classifies strategy language as process, not the English default', () => {
    const r = classifyFeedbackStatement(s('جرّب استراتيجية أخرى وطريقة مختلفة للحل.'))
    expect(r.level).toBe('process')
    expect(r.confidence).toBeGreaterThan(0)
  })

  it('classifies verification prompts as self-regulation', () => {
    const r = classifyFeedbackStatement(s('راجِع إجابتك وتحقّق من الوحدات قبل التسليم.'))
    expect(r.level).toBe('self_regulation')
  })

  it('reads diacritics, tatweel and alef variants as the same word', () => {
    const plain = classifyFeedbackStatement(s('استراتيجية'))
    const marked = classifyFeedbackStatement(s('اِسْتِرَاتِيجِيَّــة'))
    expect(marked.level).toBe(plain.level)
  })

  it('flags Arabic trait praise as a self-level risk', () => {
    const r = classifyFeedbackStatement(s('أنت ذكي جدا.'))
    expect(r.level).toBe('self')
    expect(r.fitRisks).toContain('trait_praise')
  })

  it('flags Arabic praise with no information, and clears it once a reason is given', () => {
    expect(classifyFeedbackStatement(s('أحسنت!')).fitRisks).toContain('content_free_praise')
    expect(classifyFeedbackStatement(s('أحسنت لأنك راجعت كل خطوة.')).fitRisks).not.toContain(
      'content_free_praise',
    )
  })

  it('does not match an Arabic cue inside a longer word', () => {
    // "ذكيا" is not the cue "ذكي"; the cue stands alone or not at all.
    expect(classifyFeedbackStatement(s('تذكيرا بالموعد')).level).toBe('task')
    expect(classifyFeedbackStatement(s('تذكيرا بالموعد')).confidence).toBe(0)
  })
})

describe('audit reads whole words', () => {
  it('"deadline" is not a specific reference', () => {
    expect(status(['Mind the deadline.'], 'shute-specific')).toBe('violated')
    expect(status(['Look at line 3.'], 'shute-specific')).toBe('pass')
  })

  it('"since" inside another word does not make praise informative', () => {
    expect(classifyFeedbackStatement(s('Great work, you did not wince.')).fitRisks).toContain(
      'content_free_praise',
    )
    expect(
      classifyFeedbackStatement(s('Great work, since you showed each step.')).fitRisks,
    ).not.toContain('content_free_praise')
  })

  it('"checkout" is not a verification prompt', () => {
    expect(status(['Use the checkout page.'], 'shute-self-regulation')).toBe('violated')
  })

  it('Arabic specific references and verification prompts count', () => {
    expect(status(['انظر إلى السطر الثالث.'], 'shute-specific')).toBe('pass')
    expect(status(['استخدم القانون في الخطوة الثانية.'], 'shute-specific')).toBe('pass')
    expect(status(['تحقق من الناتج.'], 'shute-self-regulation')).not.toBe('violated')
  })

  it('an Arabic direct answer with no process scaffold is a violation', () => {
    expect(status(['الإجابة هي ٤٢.'], 'shute-scaffold')).toBe('violated')
  })
})

describe('deck requests name unknown ids', () => {
  const known = CANONICAL_FEEDBACK_SCENARIOS[0]!.id

  it('reports ids it could not find and still returns the known ones', () => {
    const r = buildFeedbackDeck([known, 'no-such', 'no-such'])
    expect(r.unknownIds).toEqual(['no-such'])
    expect(r.count).toBe(r.cards.length)
    expect(r.cards.length).toBeGreaterThan(0)
  })

  it('a list of only unknown ids is visibly empty, not silently so', () => {
    const r = buildFeedbackDeck(['nope'])
    expect(r.cards).toEqual([])
    expect(r.unknownIds).toEqual(['nope'])
  })

  it('no ids exports the whole bank with nothing unknown', () => {
    const r = buildFeedbackDeck()
    expect(r.unknownIds).toEqual([])
    expect(r.cards.length).toBe(generateFeedbackFSRSCards().length)
  })

  it('every card carries a non-empty sourceRef', () => {
    for (const c of buildFeedbackDeck().cards) expect(c.sourceRef.length).toBeGreaterThan(0)
  })
})
