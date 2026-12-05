import { describe, expect, it } from 'vitest'
import {
  JOINING_DATA,
  buildJoiningDrill,
  checkPresentationForms,
  gradeSpotTheBreak,
  hasPresentationForms,
  letterJoining,
  spotTheBreakDrill,
  wordConnectionFlags,
} from '../src/original-ideas/joining-drills'

// The pinned reference the check compares against: ten sample letters including
// alef, with the joining type ArabicShaping.txt lists for each (AC-03). This
// table is held independently of the module under test, on purpose.
const PINNED_REFERENCE: Record<string, 'D' | 'R'> = {
  'ا': 'R', // U+0627 ALEF
  'ب': 'D', // U+0628 BEH
  'ت': 'D', // U+062A TEH
  'د': 'R', // U+062F DAL
  'ر': 'R', // U+0631 REH
  'س': 'D', // U+0633 SEEN
  'ع': 'D', // U+0639 AIN
  'ل': 'D', // U+0644 LAM
  'م': 'D', // U+0645 MEEM
  'و': 'R', // U+0648 WAW
}

describe('OI-T3 joining drills (AC-03)', () => {
  it('the letter table agrees with the pinned Unicode data for ten sample letters', () => {
    expect(JOINING_DATA.file).toBe('ArabicShaping.txt')
    expect(JOINING_DATA.unicodeVersion).toMatch(/^\d+\.\d+/)
    for (const [letter, type] of Object.entries(PINNED_REFERENCE)) {
      const row = letterJoining(letter.codePointAt(0)!)
      expect(row, letter).not.toBeNull()
      expect(row!.joiningType, `${letter} ${row!.name}`).toBe(type)
    }
  })

  it('the alef drill item shows no forward connection, a dual letter shows both', () => {
    const alef = buildJoiningDrill('ا')!
    expect(alef.joinsPrevious).toBe(true)
    expect(alef.joinsNext).toBe(false)
    const beh = buildJoiningDrill('ب')!
    expect(beh.joinsPrevious).toBe(true)
    expect(beh.joinsNext).toBe(true)
    const hamza = buildJoiningDrill('ء')!
    expect(hamza.joiningType).toBe('U')
  })

  it('marks between letters are transparent and never split a gap', () => {
    expect(wordConnectionFlags('باب')).toEqual([true, false])
    expect(wordConnectionFlags('بَاب')).toEqual([true, false])
    expect(wordConnectionFlags('كتب')).toEqual([true, true])
  })

  it('a spot-the-break drill grades marked gaps against the data', () => {
    const drill = spotTheBreakDrill('باب')
    expect(drill.gaps.map((g) => g.penLifts)).toEqual([false, true])
    expect(gradeSpotTheBreak(drill, [1]).correct).toBe(true)
    const wrong = gradeSpotTheBreak(drill, [0])
    expect(wrong.correct).toBe(false)
    expect(wrong.errorType).toBe('wrong_connection')
    expect(wrong.wrongGaps).toEqual([0, 1])
  })

  it('flags presentation-form code points before grading', () => {
    expect(hasPresentationForms('كتاب')).toBe(false)
    // U+FE8D is the isolated presentation form of alef (block B).
    const findings = checkPresentationForms('\uFE8Dكتاب')
    expect(findings).toHaveLength(1)
    expect(findings[0]).toMatchObject({ cp: 0xfe8d, block: 'B', index: 0 })
    expect(hasPresentationForms('\uFB50')).toBe(true) // block A
  })
})
