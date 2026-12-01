/**
 * Mixed direction shared editing (spec 09 COL-1210 to COL-1215): block direction, remote cursors,
 * selections across direction runs, numerals, Arabic diacritics, and direction in comments and chat.
 */
import { describe, expect, it } from 'vitest'
import {
  CURSOR_LABEL_HIDE_MS,
  CURSOR_STACK_PX,
  DIRECTIONS,
  MAX_ROOM_MESSAGE_CHARS,
  bubbleSide,
  caretSide,
  copyRange,
  deleteAt,
  directionMergeWins,
  displayDigits,
  firstStrongDirection,
  inheritsDirection,
  isBlockDirection,
  keepsZeroWidthJoiner,
  labelSide,
  letterForMark,
  listDirection,
  logicalOffset,
  mentionChipDirection,
  messageDirection,
  messageProblem,
  mirrorPunctuation,
  normalizeDigits,
  offsetInCodePoints,
  rangeEndSide,
  resolveDirection,
  searchMatches,
  searchMatchesIgnoringMarks,
  showsLabel,
  splitVisualPieces,
  stackCursors,
  stripDiacritics,
  trailingPunctuation,
} from '../src/editor/index'

describe('block direction', () => {
  it('takes auto, ltr or rtl, and reads auto from the first strong letter', () => {
    expect(DIRECTIONS).toEqual(['auto', 'ltr', 'rtl'])
    expect(isBlockDirection('rtl')).toBe(true)
    expect(isBlockDirection('sideways')).toBe(false)
    expect(resolveDirection('auto', 'مرحبا بالعالم')).toBe('rtl')
    expect(resolveDirection('auto', 'Hello world')).toBe('ltr')
    expect(resolveDirection('ltr', 'مرحبا')).toBe('ltr')
    expect(resolveDirection('auto', '123 !!!')).toBe('ltr')
    expect(firstStrongDirection('  ...مرحبا')).toBe('rtl')
    expect(firstStrongDirection('123')).toBeNull()
  })

  it('inherits the previous block, merges last writer wins, and follows into lists', () => {
    expect(inheritsDirection('rtl')).toBe('rtl')
    expect(
      directionMergeWins(
        { direction: 'rtl', updatedAtMs: 10 },
        { direction: 'ltr', updatedAtMs: 11 },
      ),
    ).toBe('ltr')
    expect(
      directionMergeWins(
        { direction: 'rtl', updatedAtMs: 12 },
        { direction: 'ltr', updatedAtMs: 11 },
      ),
    ).toBe('rtl')
    expect(listDirection('rtl')).toBe('rtl')
  })
})

describe('remote cursors', () => {
  it('counts logical offsets, and puts the label on the logical start side', () => {
    expect(logicalOffset('مرحبا', 2)).toBe(2)
    expect(labelSide('rtl')).toBe('end')
    expect(labelSide('ltr')).toBe('start')
    expect(caretSide('م')).toBe('rtl')
    expect(caretSide('m')).toBe('ltr')
  })

  it('draws two cursors at one offset two pixels apart and hides a still label', () => {
    const now = 1_700_000_000_000
    const stacked = stackCursors([
      { memberId: 'ann', offset: 4, movedAtMs: now },
      { memberId: 'bob', offset: 4, movedAtMs: now },
      { memberId: 'cat', offset: 9, movedAtMs: now },
    ])
    expect(stacked.map((cursor) => cursor.dx)).toEqual([0, CURSOR_STACK_PX, 0])
    expect(showsLabel({ memberId: 'ann', offset: 4, movedAtMs: now }, now + 1)).toBe(true)
    expect(
      showsLabel({ memberId: 'ann', offset: 4, movedAtMs: now }, now + CURSOR_LABEL_HIDE_MS),
    ).toBe(false)
  })
})

describe('a selection across direction runs', () => {
  const text = 'Hello مرحبا'

  it('draws as one piece per direction and copies the logical range', () => {
    const pieces = splitVisualPieces(text, { start: 0, end: 10 })
    expect(pieces.length).toBeGreaterThan(1)
    expect(pieces[0].direction).toBe('ltr')
    expect(pieces.at(-1)?.direction).toBe('rtl')
    expect(copyRange(text, { start: 0, end: 5 })).toBe('Hello')
    expect(copyRange(text, { start: 6, end: 11 })).toBe('مرحبا')
  })

  it('draws a range ending at a boundary on the side of its last character', () => {
    expect(rangeEndSide(text, { start: 0, end: 11 })).toBe('rtl')
    expect(rangeEndSide(text, { start: 0, end: 5 })).toBe('ltr')
  })
})

describe('numerals', () => {
  it('stores digits as typed, displays another style, and matches both in search', () => {
    expect(normalizeDigits('٣٤٥')).toBe('345')
    expect(normalizeDigits('۳۴۵')).toBe('345')
    expect(searchMatches('3', 'الدرس ٣')).toBe(true)
    expect(searchMatches('٣', 'Lesson 3')).toBe(true)
    expect(displayDigits('Lesson 3', 'arabic')).toBe('Lesson ٣')
    expect(displayDigits('الدرس ٣', 'latin')).toBe('الدرس 3')
  })

  it('keeps trailing punctuation at the logical end and mirrors brackets in rtl', () => {
    expect(trailingPunctuation('مرحبا!')).toEqual({ body: 'مرحبا', trailing: '!' })
    expect(trailingPunctuation('plain')).toEqual({ body: 'plain', trailing: '' })
    expect(mirrorPunctuation('(a)', 'rtl')).toBe(')a(')
    expect(mirrorPunctuation('(a)', 'ltr')).toBe('(a)')
  })
})

describe('Arabic diacritics', () => {
  it('deletes one diacritic and keeps its letter', () => {
    const written = 'كَتَبَ'
    const afterOne = deleteAt(written, 1)
    expect(afterOne.length).toBe(written.length - 1)
    expect(afterOne.startsWith('ك')).toBe(true)
    expect(letterForMark(written, 1)).toBe('ك')
  })

  it('searches without diacritics, counts code points, and keeps a zero width joiner', () => {
    expect(stripDiacritics('كَتَبَ')).toBe('كتب')
    expect(searchMatchesIgnoringMarks('كتب', 'كَتَبَ')).toBe(true)
    expect(offsetInCodePoints('abc', 99)).toBe(3)
    expect(keepsZeroWidthJoiner('a\u200Db')).toBe(true)
  })
})

describe('direction in comments and chat', () => {
  it('picks per message, keeps a mention chip in the name direction, and bounds the text', () => {
    expect(messageDirection('مرحبا')).toBe('rtl')
    expect(messageDirection('Hi all')).toBe('ltr')
    expect(mentionChipDirection('أحمد')).toBe('rtl')
    expect(mentionChipDirection('Ann')).toBe('ltr')
    expect(bubbleSide('rtl')).toBe('end')
    expect(messageProblem('a'.repeat(MAX_ROOM_MESSAGE_CHARS))).toBeNull()
    expect(messageProblem('a'.repeat(MAX_ROOM_MESSAGE_CHARS + 1))).toBe('message.length')
  })
})
