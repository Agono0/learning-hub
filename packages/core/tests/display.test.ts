import { describe, expect, it } from 'vitest'
import {
  COLUMN_MAX,
  COLUMN_MIN,
  DEFAULT_DISPLAY,
  LINE_SPACING_MAX,
  clampPrefs,
  displayFor,
  preview,
  resolveFont,
} from '../src/reading/display'

describe('reading display (CIT-006)', () => {
  it('spacing and width stay inside their ranges', () => {
    const wide = clampPrefs({
      ...DEFAULT_DISPLAY,
      lineSpacing: 4,
      columnWidth: 200,
      letterSpacing: 1,
    })
    expect(wide.lineSpacing).toBe(LINE_SPACING_MAX)
    expect(wide.columnWidth).toBe(COLUMN_MAX)
    expect(wide.letterSpacing).toBe(0.2)
    const narrow = clampPrefs({ ...DEFAULT_DISPLAY, columnWidth: 5 })
    expect(narrow.columnWidth).toBe(COLUMN_MIN)
  })

  it('an Arabic document never gets a Latin-only font', () => {
    expect(resolveFont({ ...DEFAULT_DISPLAY, fontId: 'dyslexic' }, 'arabic')).toBe('arabic-naskh')
    expect(resolveFont({ ...DEFAULT_DISPLAY, fontId: 'dyslexic' }, 'latin')).toBe('dyslexic')
    expect(resolveFont({ ...DEFAULT_DISPLAY, fontId: 'arabic-naskh' }, 'latin')).toBe('serif')
  })

  it('reflowable text gets the variables, and the preview shows the same thing', () => {
    const result = displayFor(DEFAULT_DISPLAY, 'reflowable', 'latin')
    expect(result.editable).toBe(true)
    expect(result.note).toBeNull()
    expect(result.vars['--reading-measure']).toBe('65ch')
    expect(result.vars['--reading-line-height']).toBe('1.5')
    expect(result.vars['--reading-background']).toBe('#faf6ee')
    expect(preview(DEFAULT_DISPLAY, 'latin')).toEqual(result)
    expect(
      displayFor({ ...DEFAULT_DISPLAY, warmBackground: false }, 'reflowable', 'latin').vars[
        '--reading-background'
      ],
    ).toBe('transparent')
  })

  it('a fixed-layout PDF says the options do not apply', () => {
    const result = displayFor(DEFAULT_DISPLAY, 'fixed', 'latin')
    expect(result.editable).toBe(false)
    expect(result.note).toBe('l6.display.fixedNote')
    expect(result.vars).toEqual({})
  })

  it('syncing across devices is off unless the reader turns it on', () => {
    expect(DEFAULT_DISPLAY.syncAcrossDevices).toBe(false)
  })
})
