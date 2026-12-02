import { describe, expect, it } from 'vitest'
import {
  attachMarks,
  copyText,
  displayText,
  foldForSearch,
  highlightFor,
  isBlank,
} from '../src/reading/diacritics'

const VOCALIZED = 'الكِتَابُ'

describe('search folds and display does not (VRT-003 rules 1 to 3)', () => {
  it('folds the marks away for matching', () => {
    expect(foldForSearch(VOCALIZED)).toBe('الكتاب')
    expect(foldForSearch('كـــتاب')).toBe('كتاب')
  })

  it('keeps the marks on screen and in the clipboard', () => {
    expect(displayText(VOCALIZED)).toBe(VOCALIZED)
    expect(copyText(VOCALIZED)).toBe(VOCALIZED)
  })
})

describe('highlights span the marks (VRT-003 rule 4)', () => {
  it('grows the range to cover the diacritics of the matched letters', () => {
    const range = highlightFor(VOCALIZED, 'كتاب')
    expect(range).not.toBeNull()
    const shown = VOCALIZED.slice(range!.start, range!.end)
    expect(shown).toContain('ك')
    expect(shown).toContain('ِ')
    expect(shown.length).toBeGreaterThan('كتاب'.length)
  })

  it('returns null rather than an empty highlight when the word is not there', () => {
    expect(highlightFor(VOCALIZED, 'قلم')).toBeNull()
  })
})

describe('marks stay with their letter (VRT-003 rule 5)', () => {
  it('moves a mark that starts a fallback run back to the run before it', () => {
    const runs = attachMarks([
      { text: 'ك', font: 'arabic' },
      { text: 'ِتَاب', font: 'fallback' },
    ])
    expect(runs[0]).toEqual({ text: 'كِ', font: 'arabic' })
    expect(runs[1]!.text).toBe('تَاب')
  })

  it('leaves a run that starts with a letter alone', () => {
    const runs = attachMarks([
      { text: 'ك', font: 'arabic' },
      { text: 'تاب', font: 'fallback' },
    ])
    expect(runs.map((run) => run.text)).toEqual(['ك', 'تاب'])
  })

  it('does not leave an empty run behind when a run was only marks', () => {
    const runs = attachMarks([
      { text: 'ك', font: 'arabic' },
      { text: '\u0650', font: 'fallback' },
    ])
    expect(runs).toHaveLength(1)
    expect(runs[0]!.text).toBe('ك\u0650')
  })
})

describe('tatweel is visible', () => {
  it('does not read a tatweel only string as blank', () => {
    expect(isBlank('\u0640\u0640')).toBe(false)
    expect(isBlank('   ')).toBe(true)
  })
})
