import { describe, expect, it } from 'vitest'
import {
  POPOVER_MAX_LINES,
  closePopover,
  emptyNoteNotice,
  isScrollable,
  openPopover,
  popoverKeyAction,
  screenReaderLabel,
  type NoteTarget,
} from '../src/footnotes/popover'

const NOTE: NoteTarget = { id: 'n1', label: '4', text: 'A short note.', format: 'epub' }
const MARKER = { chapterId: 'ch1', offset: 120 }

describe('keyboard (FTR-001 rule 1)', () => {
  it('opens on the keys a button opens on and closes on Escape', () => {
    expect(popoverKeyAction('Enter')).toBe('open')
    expect(popoverKeyAction(' ')).toBe('open')
    expect(popoverKeyAction('Escape')).toBe('close')
    expect(popoverKeyAction('Tab')).toBe('none')
  })
})

describe('back returns to the spot (FTR-001 rule 2)', () => {
  it('remembers where the reader was and gives it back on close', () => {
    const state = openPopover(NOTE, MARKER)
    expect(state.focus).toBe('popover')
    const closed = closePopover(state)
    expect(closed).toEqual({ focus: 'marker', returnTo: MARKER })
  })
})

describe('formats (FTR-001 rule 3)', () => {
  it('carries the format so an EPUB note and a web note are told apart', () => {
    expect(openPopover({ ...NOTE, format: 'web' }, MARKER).target.format).toBe('web')
  })
})

describe('long notes (FTR-001 rule 4)', () => {
  it('scrolls a long note and not a short one', () => {
    expect(isScrollable('one line')).toBe(false)
    expect(isScrollable('a\nb\nc\nd\ne\nf\ng')).toBe(true)
    expect(isScrollable('x'.repeat(POPOVER_MAX_LINES * 61))).toBe(true)
  })
})

describe('screen readers (FTR-001 rule 5)', () => {
  it('reads the note text with the marker label as its name', () => {
    expect(screenReaderLabel(NOTE)).toEqual({ name: '4', text: 'A short note.' })
  })

  it('says so when a note has no text instead of opening an empty box', () => {
    expect(emptyNoteNotice({ ...NOTE, text: '   ' })).toEqual({
      key: 'l6.footnotes.empty',
      label: '4',
    })
    expect(emptyNoteNotice(NOTE)).toBeNull()
  })
})
