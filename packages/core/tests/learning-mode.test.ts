import { describe, expect, it } from 'vitest'
import {
  UNKNOWN_STYLE,
  countUnknown,
  exportUnknown,
  isUnknown,
  markKnown,
  setModeForDoc,
} from '../src/reading/learning-mode'

const text = 'القراءة المنظمة تبني الفهم والقراءة'

describe('learning mode (LKP-007)', () => {
  it('marks a word known and stops treating it as unknown', () => {
    const state = markKnown({ known: [] }, 'القراءة')
    expect(isUnknown(state, 'القراءة')).toBe(false)
    expect(isUnknown(state, 'الفهم')).toBe(true)
  })

  it('marks unknown words with a style token, never a colour', () => {
    expect(countUnknown(text, { known: [] }).style).toBe(UNKNOWN_STYLE)
    expect(UNKNOWN_STYLE).toBe('underline-dotted')
  })

  it('counts distinct words per document and says nothing about difficulty', () => {
    const counts = countUnknown(text, { known: [] })
    expect(counts.words).toBe(5)
    expect(counts.unknown).toBe(5)
    expect(Object.keys(counts).sort()).toEqual(['style', 'unknown', 'words'])
  })

  it('counts a known word once and leaves it out of the unknown total', () => {
    const counts = countUnknown(text, markKnown({ known: [] }, 'القراءة'))
    expect(counts.unknown).toBe(4)
  })

  it('exports the unknown words in reading order without repeats', () => {
    expect(exportUnknown(text, { known: [] })).toEqual([
      'القراءة',
      'المنظمة',
      'تبني',
      'الفهم',
      'والقراءة',
    ])
  })

  it('turns the mode on and off per document', () => {
    expect(setModeForDoc([], 'd1', true)).toEqual(['d1'])
    expect(setModeForDoc(['d1', 'd2'], 'd1', false)).toEqual(['d2'])
  })
})
