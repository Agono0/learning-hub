import { describe, expect, it } from 'vitest'
import {
  ARABIC_KEYBOARD_LAYOUT,
  FOLD_TABLE,
  gradeWithLadder,
  keysAdjacent,
  ladderKey,
  ladderPolicyForDeckKind,
  orthographyProfile,
} from '../src/original-ideas/normalization-ladder'

describe('OI-M1 normalization ladder (AC-02)', () => {
  // The six synthetic pairs the check prescribes: exact, tashkeel difference,
  // tatweel, alef variant, ta marbuta, and a digit difference.
  const pairs = [
    { reference: 'كتاب', answer: 'كتاب', rung: 'R0' },
    { reference: 'كِتَاب', answer: 'كتاب', rung: 'R1' },
    { reference: 'كـتاب', answer: 'كتاب', rung: 'R2' },
    { reference: 'أكل', answer: 'اكل', rung: 'R3' },
    { reference: 'مدرسة', answer: 'مدرسه', rung: 'R4' },
    { reference: '٥', answer: '5', rung: 'R5' },
  ] as const

  it('returns the expected rung for each pair', () => {
    for (const { reference, answer, rung } of pairs) {
      const grade = gradeWithLadder(reference, answer)
      expect(grade.rung, `${reference} vs ${answer}`).toBe(rung)
    }
  })

  it('the exact pair returns R0 and a folded pair never reports R0', () => {
    expect(gradeWithLadder('كتاب', 'كتاب').rung).toBe('R0')
    expect(gradeWithLadder('كِتَاب', 'كتاب').rung).not.toBe('R0')
  })

  it('the alef pair returns R3 and names the folded character', () => {
    const grade = gradeWithLadder('أكل', 'اكل')
    expect(grade.rung).toBe('R3')
    expect(grade.verdict).toBe('correct-with-note')
    expect(grade.folded).toContainEqual({ from: 'أ', to: 'ا', side: 'reference' })
    expect(grade.note).toContain('أ')
  })

  it('R0 to R2 are silent, R3 to R5 carry an orthography note', () => {
    expect(gradeWithLadder('كتاب', 'كتاب').verdict).toBe('correct')
    expect(gradeWithLadder('كِتَاب', 'كتاب').verdict).toBe('correct')
    expect(gradeWithLadder('مدرسة', 'مدرسه').verdict).toBe('correct-with-note')
    expect(gradeWithLadder('٥', '5').verdict).toBe('correct-with-note')
  })

  it('a deck policy caps the ladder: an orthography deck stops at R1', () => {
    const policy = ladderPolicyForDeckKind('orthography')
    expect(policy.maxRung).toBe('R1')
    expect(gradeWithLadder('مدرسة', 'مدرسه', policy).verdict).toBe('incorrect')
    expect(gradeWithLadder('كِتاب', 'كتاب', policy).verdict).toBe('correct')
  })

  it('math decks stop at R2 so digit folding cannot hide an error', () => {
    const policy = ladderPolicyForDeckKind('math')
    expect(gradeWithLadder('٥', '5', policy).verdict).toBe('incorrect')
  })

  it('R6 counts one-key adjacency as a typo that never moves the estimate', () => {
    // ل and ا are adjacent on the standard Arabic layout (home row).
    expect(keysAdjacent(ARABIC_KEYBOARD_LAYOUT, 'ل', 'ا')).toBe(true)
    const grade = gradeWithLadder('كلب', 'كاب')
    expect(grade.rung).toBe('R6')
    expect(grade.verdict).toBe('typo')
    expect(grade.affectsKnowledgeEstimate).toBe(false)
    // Two differences is not a typo.
    expect(gradeWithLadder('كلب', 'كبا').verdict).toBe('incorrect')
    // Unknown layout disables the tolerance entirely.
    expect(gradeWithLadder('كلب', 'كاب', { maxRung: 'R6' }, null).verdict).toBe('incorrect')
  })

  it('no match returns the maxRung key and a null rung', () => {
    const grade = gradeWithLadder('قلم', 'كتاب')
    expect(grade.rung).toBeNull()
    expect(grade.verdict).toBe('incorrect')
    expect(grade.key).toBe(ladderKey('كتاب', 'R5'))
  })

  it('the fold table is versioned and names each rung', () => {
    expect(FOLD_TABLE.unicodeVersion).toMatch(/^\d+\.\d+$/)
    expect(FOLD_TABLE.rows.map((r) => r.rung)).toEqual(['R1', 'R2', 'R3', 'R4', 'R5', 'R6'])
  })

  it('builds a per-learner orthography profile from folded distinctions', () => {
    const grades = [gradeWithLadder('أكل', 'اكل'), gradeWithLadder('إلى', 'الى')]
    const profile = orthographyProfile(grades)
    expect(profile['أ→ا']).toBe(1)
    expect(profile['إ→ا']).toBe(1)
  })
})
