/**
 * EDT-1 (section 6, slice V): the editor surface behavior of the mixed-direction rules, spec 09
 * COL-1211 to COL-1214. Pure decisions; the DOM is tested in apps/web/tests/editor-mixed-direction-ui.test.ts.
 */
import { describe, expect, it } from 'vitest'
import {
  codePointsBefore,
  copiedText,
  cursorViews,
  deleteDiacritic,
  shownDigits,
} from '../src/editor/surface'
import { DEFAULT_EDITOR_PREFS, readPrefs, writePrefs } from '../src/blocks/editor-prefs'
import { EDITOR_PREF_ROWS } from '../src/blocks/editor-prefs-rows'

const KATABA = 'كَتَبَ'

describe('Backspace on a diacritic (COL-1214)', () => {
  it('removes the mark and keeps the letter', () => {
    // caret after the fatha that follows the first letter
    const out = deleteDiacritic(KATABA, 2, 2, 'Backspace')
    expect(out).toEqual({ value: 'كتَبَ', caret: 1 })
  })
  it('Delete removes the mark after the caret', () => {
    expect(deleteDiacritic(KATABA, 1, 1, 'Delete')).toEqual({ value: 'كتَبَ', caret: 1 })
  })
  it('leaves a letter, a selection and the text edges to the field', () => {
    expect(deleteDiacritic(KATABA, 1, 1, 'Backspace')).toBeNull()
    expect(deleteDiacritic(KATABA, 0, 2, 'Backspace')).toBeNull()
    expect(deleteDiacritic(KATABA, 0, 0, 'Backspace')).toBeNull()
    expect(deleteDiacritic(KATABA, KATABA.length, KATABA.length, 'Delete')).toBeNull()
  })
  it('counts code points, not UTF-16 units', () => {
    expect(codePointsBefore('a😀b', 3)).toBe(2)
  })
})

describe('copy takes the logical range (COL-1212)', () => {
  it('copies a mixed line in reading order and keeps a surrogate pair whole', () => {
    const text = 'abc مرحبا 😀 def'
    expect(copiedText(text, 4, 9)).toBe('مرحبا')
    expect(copiedText(text, 10, 12)).toBe('😀')
  })
})

describe('digit display (COL-1213)', () => {
  it('shows the text as typed, Latin, or Arabic Indic without touching the stored text', () => {
    const typed = 'سنة 2026 و ٣'
    expect(shownDigits(typed, 'typed')).toBe(typed)
    expect(shownDigits(typed, 'latin')).toBe('سنة 2026 و 3')
    expect(shownDigits(typed, 'arabic')).toBe('سنة ٢٠٢٦ و ٣')
  })
  it('is a stored editor preference with a settings row, default as typed', () => {
    expect(DEFAULT_EDITOR_PREFS.digits).toBe('typed')
    const read = readPrefs(writePrefs({ ...DEFAULT_EDITOR_PREFS, digits: 'arabic' }))
    expect(read.prefs.digits).toBe('arabic')
    expect(readPrefs('{"digits":"roman"}').prefs.digits).toBe('typed')
    const row = EDITOR_PREF_ROWS.find((r) => r.id === 'editor.digits')!
    expect(row.kind).toBe('choice')
    if (row.kind === 'choice') {
      expect(row.options).toEqual(['typed', 'latin', 'arabic'])
      expect(row.read(row.write(DEFAULT_EDITOR_PREFS, 'latin'))).toBe('latin')
      expect(row.write(DEFAULT_EDITOR_PREFS, 'bogus')).toEqual(DEFAULT_EDITOR_PREFS)
    }
  })
})

describe('remote cursors in a row (COL-1211)', () => {
  const now = 10_000
  it('puts the label on the text side, mirrored for an rtl interface', () => {
    const one = [{ userId: 'u1', anchor: 2, head: 2, movedAtMs: now }]
    expect(cursorViews(one, 'hello', now, 'ltr')[0]!.side).toBe('start')
    expect(cursorViews(one, 'مرحبا', now, 'ltr')[0]!.side).toBe('end')
    expect(cursorViews(one, 'مرحبا', now, 'rtl')[0]!.side).toBe('start')
    expect(cursorViews(one, 'hello', now, 'rtl')[0]!.side).toBe('end')
  })
  it('draws cursors at one offset two pixels apart and hides a still label after three seconds', () => {
    const views = cursorViews(
      [
        { userId: 'a', anchor: 1, head: 1, movedAtMs: now - 2_999 },
        { userId: 'b', anchor: 1, head: 1, movedAtMs: now - 3_000 },
      ],
      'text',
      now,
      'ltr',
    )
    expect(views.map((v) => v.dx)).toEqual([0, 2])
    expect(views.map((v) => v.showLabel)).toEqual([true, false])
  })
  it('splits a selection across direction runs into pieces', () => {
    const [view] = cursorViews(
      [{ userId: 'a', anchor: 6, head: 0, movedAtMs: now }],
      'abc مرحبا',
      now,
      'ltr',
    )
    expect(view!.pieces.map((p) => p.direction)).toEqual(['ltr', 'rtl'])
    expect(view!.length).toBe(9)
    expect(
      cursorViews([{ userId: 'a', anchor: 3, head: 3, movedAtMs: now }], 'abc', now, 'ltr')[0]!
        .pieces,
    ).toEqual([])
  })
})
