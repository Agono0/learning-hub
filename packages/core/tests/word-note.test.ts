import { describe, expect, it } from 'vitest'
import { attachWordNote, exportWordNotes, noteMark, notesAt } from '../src/reading/word-note'

const note = (id: string, start: number, end: number, text: string) => ({
  id,
  word: 'word',
  start,
  end,
  note: text,
})

describe('word notes (LKP-005)', () => {
  it('attaches to a range and refuses an empty one', () => {
    expect(attachWordNote([], note('1', 3, 7, 'gloss'))).toHaveLength(1)
    expect(attachWordNote([], note('1', 5, 5, 'gloss'))).toHaveLength(0)
    expect(attachWordNote([], note('1', 3, 7, '   '))).toHaveLength(0)
  })

  it('keeps one note per range instead of stacking two marks', () => {
    const first = attachWordNote([], note('1', 3, 7, 'first'))
    const second = attachWordNote(first, note('2', 4, 6, 'second'))
    expect(second).toHaveLength(1)
    expect(second[0]!.note).toBe('second')
  })

  it('gives every mark a symbol and a label, never colour alone', () => {
    expect(noteMark(0)).toEqual({ symbol: '†', label: '1' })
    expect(noteMark(4)).toEqual({ symbol: '†', label: '5' })
  })

  it('finds the note at a position and exports it numbered like its mark', () => {
    const notes = attachWordNote(
      attachWordNote([], note('1', 0, 4, 'first')),
      note('2', 8, 12, 'second'),
    )
    expect(notesAt(notes, 9)?.note).toBe('second')
    expect(notesAt(notes, 6)).toBeNull()
    const exported = exportWordNotes('the text', notes)
    expect(exported).toContain('†1 word: first')
    expect(exported).toContain('‡2 word: second')
  })
})
