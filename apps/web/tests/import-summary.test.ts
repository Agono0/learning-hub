import * as React from 'react'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { summarizeImport } from '../src/lib/import-summary'
import { StatusLineView } from '../src/components/StatusLineView'

;(globalThis as { React?: typeof React }).React = React

describe('summarizeImport', () => {
  it('a clean import has no warning', () => {
    expect(summarizeImport({ imported: 12 })).toEqual({
      headline: 'Imported 12 cards',
      warning: null,
    })
    expect(summarizeImport({ imported: 1, rejectedCards: 0, skippedModels: [] }).warning).toBeNull()
  })

  it('reports rejected cards with a correct singular and plural', () => {
    expect(summarizeImport({ imported: 3, rejectedCards: 1 }).warning).toBe(
      '1 card was not imported because it failed validation.',
    )
    expect(summarizeImport({ imported: 3, rejectedCards: 4 }).warning).toBe(
      '4 cards were not imported because they failed validation.',
    )
  })

  it('names skipped note types and does not invent counts or reasons', () => {
    const w = summarizeImport({ imported: 5, skippedModels: ['Image Occlusion'] }).warning!
    expect(w).toBe('Notes using 1 unsupported note type were skipped: Image Occlusion.')
    expect(w).not.toMatch(/\d+ notes/)
  })

  it('says both when both happened, and keeps an import of zero visible', () => {
    const s = summarizeImport({ imported: 0, rejectedCards: 2, skippedModels: ['A', 'B'] })
    expect(s.headline).toBe('Imported 0 cards')
    expect(s.warning).toContain('2 cards were not imported')
    expect(s.warning).toContain('2 unsupported note types were skipped: A, B.')
  })

  it('caps the names shown, truncates long names and ignores blanks', () => {
    const names = ['Alpha', 'B', 'C', 'D', 'E', 'F', 'G', '  ']
    const w = summarizeImport({ imported: 1, skippedModels: names }).warning!
    expect(w).toContain('7 unsupported note types')
    expect(w).toContain('Alpha, B, C, D, E and 2 more.')
    const long = summarizeImport({ imported: 1, skippedModels: ['x'.repeat(200)] }).warning!
    expect(long.length).toBeLessThan(160)
    expect(long).toContain('…')
  })
})

describe('IRS-001 rule 8: the summary names why cards were refused', () => {
  it('repeats the reasons the server sent, at most two, and counts the rest', () => {
    const s = summarizeImport({
      imported: 2,
      rejectedCards: 4,
      rejections: [
        { index: 3, reason: 'basic.front: Required' },
        { index: 5, reason: 'basic.back: Required' },
        { index: 9, reason: 'cloze.text: Required' },
      ],
      rejectionsTruncated: true,
    })
    expect(s.warning).toContain('4 cards were not imported')
    expect(s.warning).toContain(
      'First refused: card 3: basic.front: Required; card 5: basic.back: Required (and 2 more).',
    )
  })

  it('keeps the old wording when the server sends no reasons', () => {
    const s = summarizeImport({ imported: 3, rejectedCards: 1 })
    expect(s.warning).toBe('1 card was not imported because it failed validation.')
  })

  it('ignores malformed reason rows instead of printing them', () => {
    const s = summarizeImport({
      imported: 1,
      rejectedCards: 2,
      // A server that sends junk must not turn into a sentence.
      rejections: [{ index: 0, reason: '' } as never],
    })
    expect(s.warning).toBe('2 cards were not imported because they failed validation.')
  })
})

describe('summarizeImport duplicates', () => {
  it('names the first repeat and says how many there were', () => {
    const summary = summarizeImport({
      imported: 12,
      duplicateCards: 2,
      duplicates: [
        { index: 5, firstIndex: 1 },
        { index: 9, firstIndex: 1 },
      ],
    })
    expect(summary.headline).toBe('Imported 12 cards')
    expect(summary.warning).toBe('2 cards repeat an earlier card (card 5 repeats card 1).')
  })

  it('uses the singular for one repeat', () => {
    const summary = summarizeImport({
      imported: 3,
      duplicateCards: 1,
      duplicates: [{ index: 3, firstIndex: 1 }],
    })
    expect(summary.warning).toBe('1 card repeats an earlier card (card 3 repeats card 1).')
  })

  it('says nothing about repeats when the server reports none', () => {
    const summary = summarizeImport({ imported: 3 })
    expect(summary.warning).toBeNull()
  })

  it('still reports the count when the server sent no positions', () => {
    const summary = summarizeImport({ imported: 9, duplicateCards: 3 })
    expect(summary.warning).toBe('3 cards repeat an earlier card.')
  })

  it('keeps the repeat line beside the rejection line rather than replacing it', () => {
    const summary = summarizeImport({
      imported: 4,
      rejectedCards: 1,
      rejections: [{ index: 2, reason: 'front is required' }],
      duplicateCards: 1,
      duplicates: [{ index: 4, firstIndex: 1 }],
    })
    expect(summary.warning).toContain('1 card was not imported')
    expect(summary.warning).toContain('1 card repeats an earlier card')
  })
})

describe('StatusLineView', () => {
  const html = (kind: 'ok' | 'warn' | 'error' | 'info') =>
    renderToStaticMarkup(createElement(StatusLineView, { line: { kind, text: 'x' } }))

  it('a partial import is visibly a warning, announced, and labelled in text', () => {
    const warn = html('warn')
    expect(warn).toContain('Partly imported.')
    expect(warn).toContain('role="alert"')
    expect(warn).toContain('amber')
    expect(html('ok')).not.toContain('Partly imported')
    expect(html('ok')).not.toContain('role=')
  })
})
