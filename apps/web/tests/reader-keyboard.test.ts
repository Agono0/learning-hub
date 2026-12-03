/** The reader's keyboard model (spec 18/07 RAX-001). */
import { describe, expect, it } from 'vitest'
import {
  ANNOUNCE_QUOTE_CHARS,
  annotationTargets,
  headingTargets,
  stepTarget,
  READER_LINE_PX,
  READER_SCREEN_OVERLAP_PX,
  annotationAnnouncement,
  headingAnnouncement,
  normalizeReaderDigits,
  parseGoTo,
  readerCommandFor,
  readerKeyIgnored,
  screenStep,
  stepIndex,
} from '@/lib/reader-keys'
import { DEFAULT_SHORTCUTS, normalizeCombo } from '@learning-hub/core/tasks/shortcuts'

describe('reader surface defaults', () => {
  it('registers the reader bindings in the shortcut map', () => {
    const combos = DEFAULT_SHORTCUTS.filter((b) => b.surface === 'reader').map(
      (b) => b.defaultCombo,
    )
    expect(combos).toContain('j')
    expect(combos).toContain('space')
    expect(combos).toContain('shift+space')
    expect(combos).toContain(']')
    expect(combos).toContain('[')
    expect(combos).toContain('n')
    expect(combos).toContain('p')
    expect(combos).toContain('g')
    expect(combos).toContain('home')
    expect(combos).toContain('end')
  })

  it('accepts the square brackets through the combo grammar', () => {
    expect(normalizeCombo(']')).toBe(']')
    expect(normalizeCombo('[')).toBe('[')
  })
})

describe('commands and scroll arithmetic', () => {
  it('scrolls one line for j and back for k', () => {
    expect(readerCommandFor('j', 800)).toEqual({ kind: 'scroll', by: READER_LINE_PX })
    expect(readerCommandFor('k', 800)).toEqual({ kind: 'scroll', by: -READER_LINE_PX })
  })

  it('scrolls a screen minus the overlap for space', () => {
    expect(screenStep(800)).toBe(800 - READER_SCREEN_OVERLAP_PX)
    expect(readerCommandFor('space', 800)).toEqual({ kind: 'scroll', by: 760 })
    expect(readerCommandFor('shift+space', 800)).toEqual({ kind: 'scroll', by: -760 })
    // A tiny viewport still moves by a line rather than backwards.
    expect(screenStep(20)).toBe(READER_LINE_PX)
  })

  it('maps the navigation keys', () => {
    expect(readerCommandFor(']', 800)).toEqual({ kind: 'heading', step: 1 })
    expect(readerCommandFor('[', 800)).toEqual({ kind: 'heading', step: -1 })
    expect(readerCommandFor('n', 800)).toEqual({ kind: 'annotation', step: 1 })
    expect(readerCommandFor('p', 800)).toEqual({ kind: 'annotation', step: -1 })
    expect(readerCommandFor('g', 800)).toEqual({ kind: 'go-to' })
    expect(readerCommandFor('home', 800)).toEqual({ kind: 'start' })
    expect(readerCommandFor('end', 800)).toEqual({ kind: 'end' })
    expect(readerCommandFor('x', 800)).toBeNull()
  })
})

describe('when a press belongs to someone else', () => {
  it('ignores keys typed in a field', () => {
    expect(readerKeyIgnored({ tagName: 'INPUT' }, {})).toBe(true)
    expect(readerKeyIgnored({ tagName: 'textarea' }, {})).toBe(true)
    expect(readerKeyIgnored({ tagName: 'DIV', isContentEditable: true }, {})).toBe(true)
    expect(readerKeyIgnored({ tagName: 'DIV' }, {})).toBe(false)
  })

  it('leaves copy, select all and find alone', () => {
    expect(readerKeyIgnored({ tagName: 'DIV' }, { ctrlKey: true })).toBe(true)
    expect(readerKeyIgnored({ tagName: 'DIV' }, { metaKey: true })).toBe(true)
    expect(readerKeyIgnored({ tagName: 'DIV' }, { altKey: true })).toBe(true)
    // shift is part of one binding, so it never disables the surface on its own
    expect(readerKeyIgnored({ tagName: 'DIV' }, { shiftKey: true } as never)).toBe(false)
  })
})

describe('the go-to box', () => {
  it('reads a page number and rejects one out of range with the range', () => {
    expect(parseGoTo('12', 40)).toEqual({ ok: true, index: 12 })
    expect(parseGoTo(' 3 ', 40)).toEqual({ ok: true, index: 3 })
    expect(parseGoTo('41', 40)).toEqual({ ok: false, code: 'out-of-range', max: 40 })
    expect(parseGoTo('0', 40)).toEqual({ ok: false, code: 'out-of-range', max: 40 })
    expect(parseGoTo('', 40)).toEqual({ ok: false, code: 'empty', max: 40 })
  })

  it('accepts Arabic-Indic digits', () => {
    expect(normalizeReaderDigits('١٢')).toBe('12')
    expect(normalizeReaderDigits('۱۲')).toBe('12')
    expect(parseGoTo('١٢', 40)).toEqual({ ok: true, index: 12 })
  })
})

describe('landing on a heading or an annotation', () => {
  it('announces a heading by its text', () => {
    expect(headingAnnouncement('  Chapter two  ')).toBe('Chapter two')
  })

  it('announces an annotation by the start of its quote', () => {
    const short = 'A short quote'
    expect(annotationAnnouncement(short)).toBe(short)
    const long = 'x'.repeat(ANNOUNCE_QUOTE_CHARS + 20)
    expect(annotationAnnouncement(long)).toHaveLength(ANNOUNCE_QUOTE_CHARS + 1)
    expect(annotationAnnouncement(long).endsWith('…')).toBe(true)
  })

  it('steps through a sorted list and stops at the ends', () => {
    const marks = [1, 4, 9]
    expect(stepIndex(marks, 0, 1)).toBe(1)
    expect(stepIndex(marks, 4, 1)).toBe(9)
    expect(stepIndex(marks, 9, 1)).toBeNull()
    expect(stepIndex(marks, 9, -1)).toBe(4)
    expect(stepIndex(marks, 1, -1)).toBeNull()
  })
})

describe('targets for the heading and annotation keys', () => {
  it('collects the pages that carry a heading, once each and in order', () => {
    expect(headingTargets([{ page: 4 }, { page: 2 }, { page: 4 }])).toEqual([2, 4])
  })

  it('collects the pages that carry an annotation, once each and in order', () => {
    expect(annotationTargets([9, 3, 9, 1])).toEqual([1, 3, 9])
  })

  it('steps to the next and previous target and stops at the ends', () => {
    expect(stepTarget([1, 3, 9], 1, 1)).toBe(3)
    expect(stepTarget([1, 3, 9], 9, 1)).toBeNull()
    expect(stepTarget([1, 3, 9], 3, -1)).toBe(1)
    expect(stepTarget([1, 3, 9], 1, -1)).toBeNull()
  })
})
