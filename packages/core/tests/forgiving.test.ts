/**
 * Forgiving input (spec 16.67 OBS-006): whitespace and copied zero-width characters are cleaned, a
 * near-miss tag gets a suggestion, and every listed action answers "can I undo this?" from one table.
 */
import { describe, expect, it } from 'vitest'
import {
  UNDO_ACTIONS,
  UNDO_WINDOW_SECONDS,
  cleanInput,
  cleanTagInput,
  preserveDraft,
  restoreDraft,
  suggestTagFix,
  undoIsPromised,
  undoOffer,
} from '../src/cognitive/forgiving'

describe('clean input', () => {
  it('trims and collapses runs of whitespace without changing case', () => {
    expect(cleanInput('  Arabic   101 \n')).toBe('Arabic 101')
  })

  it('removes the zero-width characters a copy-paste brings along', () => {
    expect(cleanInput('verb\u200Bs')).toBe('verbs')
  })

  it('folds a tag the same way the tag registry does', () => {
    expect(cleanTagInput('  أفعال ')).toBe(cleanTagInput('افعال'))
  })
})

describe('tag typo help', () => {
  it('suggests the near miss and leaves the exact match out', () => {
    const fixes = suggestTagFix('verbz', ['verbs', 'nouns', 'verbz'])
    expect(fixes[0]!.tag).toBe('verbs')
    expect(fixes.map((fix) => fix.tag)).not.toContain('verbz')
  })

  it('returns nothing for an empty field', () => {
    expect(suggestTagFix('   ', ['verbs'])).toEqual([])
  })
})

describe('undo', () => {
  it('offers undo inside the window and closes it after', () => {
    const window = UNDO_WINDOW_SECONDS['delete-card'] * 1000
    expect(undoOffer('delete-card', 0, window - 1_000)).toMatchObject({
      available: true,
      secondsLeft: 1,
    })
    expect(undoOffer('delete-card', 0, window + 1)).toEqual({
      available: false,
      secondsLeft: 0,
      labelKey: 'cognitive.forgiving.undo',
    })
  })

  it('declares a window for every promised action', () => {
    for (const action of UNDO_ACTIONS) expect(UNDO_WINDOW_SECONDS[action]).toBeGreaterThan(0)
    expect(undoIsPromised('bulk-delete')).toBe(true)
    expect(undoIsPromised('rename-workspace')).toBe(false)
  })
})

describe('drafts', () => {
  it('keeps what was typed and restores the whole draft', () => {
    const draft = preserveDraft({ title: 'Half written', body: 'notes' }, 5_000)
    expect(restoreDraft(draft)).toEqual({ title: 'Half written', body: 'notes' })
    expect(restoreDraft(null)).toBeNull()
  })
})
