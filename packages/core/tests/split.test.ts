import { describe, expect, it } from 'vitest'
import {
  SPLIT_FOCUS_ORDER,
  SPLIT_MIN_WIDTH,
  anchorNoteToSelection,
  notesForPages,
  paneSide,
  readSplitPref,
  splitMode,
  writeSplitPref,
  type PaneNote,
} from '../src/reading/split'

const notes: PaneNote[] = [
  { id: 'n2', page: 2, text: 'second' },
  { id: 'n1', page: 1, text: 'first' },
  { id: 'n3', page: 5, text: 'elsewhere' },
]

describe('split view reading and notes (BMK-008)', () => {
  it('splits on a wide screen and becomes tabs on a narrow one', () => {
    expect(splitMode(SPLIT_MIN_WIDTH)).toBe('split')
    expect(splitMode(480)).toBe('tabs')
  })

  it('the pane side mirrors the document unless the reader picked one', () => {
    expect(paneSide('ltr')).toBe('right')
    expect(paneSide('rtl')).toBe('left')
    expect(paneSide('rtl', 'right')).toBe('right')
  })

  it('shows the notes of the pages on screen, in page order', () => {
    expect(notesForPages(notes, [2, 1]).map((n) => n.id)).toEqual(['n1', 'n2'])
    expect(notesForPages(notes, [5]).map((n) => n.id)).toEqual(['n3'])
    expect(notesForPages(notes, [])).toEqual([])
  })

  it('anchors a note typed in the pane to the selection it was typed at', () => {
    const first = notes[0]
    if (first === undefined) throw new Error('note')
    const anchored = anchorNoteToSelection(first, { start: 10, end: 20, quote: 'some words' })
    expect(anchored.anchor).toEqual({ start: 10, end: 20, quote: 'some words' })
    const unchanged = anchorNoteToSelection(first, { start: 5, end: 5, quote: '' })
    expect(unchanged.anchor).toBeUndefined()
  })

  it('runs focus through the document first and the pane second', () => {
    expect(SPLIT_FOCUS_ORDER).toEqual(['document', 'pane'])
  })

  it('remembers the layout per device', () => {
    const pref = { deviceId: 'phone', mode: 'tabs' as const, side: 'left' as const }
    const stored = writeSplitPref([], pref)
    expect(readSplitPref(stored, 'phone')).toEqual(pref)
    expect(readSplitPref(stored, 'tablet')).toBeNull()
    const replaced = writeSplitPref(stored, { ...pref, mode: 'split' })
    expect(replaced).toHaveLength(1)
    expect(replaced[0]?.mode).toBe('split')
  })
})
