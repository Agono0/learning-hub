import { describe, expect, it } from 'vitest'
import {
  IMPORT_SUMMARY_MAX_NAMES,
  IMPORT_SUMMARY_MAX_NAME_CHARS,
  inventsCounts,
  plural,
  shortModelName,
  summarizeImport,
} from '../src/platform-import-summary'

describe('import summary (PLAT-971)', () => {
  it('gives a clean import a headline and no warning (rule 5, acceptance 1)', () => {
    expect(summarizeImport({ imported: 12 })).toEqual({
      headline: 'Imported 12 cards',
      warning: null,
    })
    expect(summarizeImport({ imported: 1 }).headline).toBe('Imported 1 card')
    expect(summarizeImport({}).headline).toBe('Imported 0 cards')
  })

  it('names at most five skipped models and counts the rest (rule 3, acceptance 2)', () => {
    expect(IMPORT_SUMMARY_MAX_NAMES).toBe(5)
    const models = ['a1', 'b2', 'c3', 'd4', 'e5', 'f6', 'g7', 'h8']
    const summary = summarizeImport({ imported: 3, skippedModels: models })
    expect(summary.warning).toContain('8 unsupported note types')
    expect(summary.warning).toContain('a1, b2, c3, d4, e5')
    expect(summary.warning).toContain('and 3 more')
    expect(summary.warning).not.toContain('f6')
  })

  it('truncates a long model name and pluralizes deliberately (rules 3-4)', () => {
    expect(IMPORT_SUMMARY_MAX_NAME_CHARS).toBe(40)
    expect(shortModelName('x'.repeat(60))).toHaveLength(40)
    expect(shortModelName('  spaced   name ')).toBe('spaced name')
    expect(plural(1, 'card was', 'cards were')).toBe('card was')
    expect(plural(2, 'card was', 'cards were')).toBe('cards were')
    const one = summarizeImport({ imported: 2, rejectedCards: 1 })
    expect(one.warning).toContain('1 card was not imported because it failed validation')
    const two = summarizeImport({ imported: 2, rejectedCards: 2 })
    expect(two.warning).toContain('2 cards were not imported because they failed validation')
  })

  it('states no per-model count and no rejection reason (rule 2, acceptance 3)', () => {
    const summary = summarizeImport({ imported: 1, rejectedCards: 4, skippedModels: ['kanban'] })
    const text = JSON.stringify(summary)
    expect(text).not.toContain('notes held')
    expect(text).not.toContain('because the front was empty')
    expect(inventsCounts()).toBe(false)
  })
})
