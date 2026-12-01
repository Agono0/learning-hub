/**
 * Question provenance (spec 24/16 ARE-186).
 *
 * The rule that matters most is rule 4: a question with no provenance shows
 * `unknown`, never a fabricated source. The rest is that an export states what
 * the author wrote, as one batch line when the whole export agrees and per
 * question when it does not.
 */
import { describe, expect, it } from 'vitest'
import {
  canCollapseProvenance,
  exportProvenanceBlock,
  normaliseProvenance,
  provenanceLabelKey,
  provenanceStatement,
  validateProvenance,
  type AttributedQuestion,
} from '../src/exam-attribution'

const attributed = (over: Partial<AttributedQuestion> = {}): AttributedQuestion => ({
  stableId: 'q-1',
  provenance: { source: 'authored', ref: null, licenseNote: '' },
  ...over,
})

describe('provenance (ARE-186)', () => {
  it('ARE-186 rule 4: no provenance is stored as unknown, never invented', () => {
    expect(normaliseProvenance(undefined).source).toBe('unknown')
    expect(normaliseProvenance(null)).toEqual({ source: 'unknown', ref: null, licenseNote: '' })
    expect(normaliseProvenance({ source: 'web_capture' })).toEqual({
      source: 'web_capture',
      ref: null,
      licenseNote: '',
    })
  })

  it('trims the reference and the note, and keeps the author words as written', () => {
    const provenance = normaliseProvenance({
      source: 'file_import',
      ref: '  past-paper-2019.pdf  ',
      licenseNote: '  راجع شروط الاستخدام  ',
    })
    expect(provenance.ref).toBe('past-paper-2019.pdf')
    expect(provenance.licenseNote).toBe('راجع شروط الاستخدام')
  })

  it('refuses a source type the app cannot render, but not a missing one', () => {
    expect(validateProvenance({ source: 'carrier_pigeon' as never })).toHaveLength(1)
    expect(validateProvenance({ source: 'deck_import' })).toEqual([])
    expect(validateProvenance(undefined)).toEqual([])
  })

  it('labels a source through the catalog, not through its raw value', () => {
    expect(provenanceLabelKey('pasted')).toBe('exam.attribution.source.pasted')
  })
})

describe('the export statement (ARE-186 rule 3)', () => {
  it('states provenance per question when the export does not agree', () => {
    const lines = provenanceStatement([
      attributed(),
      attributed({ stableId: 'q-2', provenance: { source: 'deck_import', ref: 'deck A' } }),
    ])
    expect(lines.map((l) => l.source)).toEqual(['authored', 'deck_import'])
    expect(lines[1]?.ref).toBe('deck A')
  })

  it('ARE-186 acceptance: an export carries the provenance statement', () => {
    const block = exportProvenanceBlock([
      attributed({
        provenance: {
          source: 'file_import',
          ref: 'past-paper-2019.pdf',
          licenseNote: 'past papers may have usage terms',
        },
      }),
    ])
    expect(block).toHaveLength(1)
    expect(block[0]).toBe(
      'q-1: file_import (past-paper-2019.pdf) - past papers may have usage terms',
    )
  })

  it('collapses to one batch line when every question shares one provenance', () => {
    const questions = [
      attributed({ stableId: 'q-1' }),
      attributed({ stableId: 'q-2' }),
      attributed({ stableId: 'q-3' }),
    ]
    expect(canCollapseProvenance(questions)).toBe(true)
    const block = exportProvenanceBlock(questions)
    expect(block).toHaveLength(1)
    expect(block[0]).toContain('authored')
  })

  it('does not collapse when the license notes differ, even with one source', () => {
    const questions = [
      attributed({ provenance: { source: 'authored', licenseNote: '' } }),
      attributed({ provenance: { source: 'authored', licenseNote: 'راجع الشروط' } }),
    ]
    expect(canCollapseProvenance(questions)).toBe(false)
    expect(exportProvenanceBlock(questions)).toHaveLength(2)
  })

  it('exports an unknown question as unknown and an empty export as nothing', () => {
    const block = exportProvenanceBlock([{ stableId: 'q-old' }])
    expect(block[0]).toBe('q-old: unknown')
    expect(exportProvenanceBlock([])).toEqual([])
    expect(canCollapseProvenance([])).toBe(false)
  })
})
