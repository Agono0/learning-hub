import { describe, expect, it } from 'vitest'
import {
  CITATION_FORMATS,
  PASSAGE_MAX_CHARS,
  copyPayload,
  formatCitation,
  formatLabel,
  passageWithinLimit,
} from '../src/reading/cite'

const meta = { title: 'Thesis', author: 'A. Reader', year: '2020' }

describe('cite a passage (CIT-001)', () => {
  it('offers three formats, and the two styled ones are labeled as like', () => {
    expect(CITATION_FORMATS).toEqual(['plain', 'apa', 'mla'])
    expect(formatLabel('apa')).toBe('l6.cite.format.apaLike')
    expect(formatLabel('mla')).toBe('l6.cite.format.mlaLike')
    expect(formatLabel('plain')).toBe('l6.cite.format.plain')
  })

  it('builds each format from the metadata and the page label', () => {
    expect(formatCitation(meta, { format: 'plain', pageLabel: 'p. 12' })).toBe(
      'Thesis. A. Reader. 2020. p. 12.',
    )
    expect(formatCitation(meta, { format: 'apa', pageLabel: 'p. 12' })).toBe(
      'A. Reader (2020). Thesis. p. 12.',
    )
    expect(formatCitation(meta, { format: 'mla', pageLabel: 'p. 12' })).toBe(
      'A. Reader. Thesis. 2020. p. 12.',
    )
  })

  it('leaves a missing field out instead of inventing one', () => {
    expect(
      formatCitation(
        { title: 'Thesis', author: null, year: '2020' },
        { format: 'plain', pageLabel: 'p. 4' },
      ),
    ).toBe('Thesis. 2020. p. 4.')
    expect(
      formatCitation(
        { title: null, author: null, year: '2020' },
        { format: 'apa', pageLabel: null },
      ),
    ).toBe('(2020).')
    expect(
      formatCitation(
        { title: '   ', author: null, year: null },
        { format: 'mla', pageLabel: null },
      ),
    ).toBe('')
  })

  it('a passage over the limit is refused, not cut', () => {
    expect(passageWithinLimit('short  passage ')).toEqual({ ok: true, text: 'short passage' })
    const long = 'x'.repeat(PASSAGE_MAX_CHARS + 1)
    expect(passageWithinLimit(long)).toEqual({
      ok: false,
      reason: 'too-long',
      length: PASSAGE_MAX_CHARS + 1,
    })
    expect(passageWithinLimit('a'.repeat(50), 40)).toEqual({
      ok: false,
      reason: 'too-long',
      length: 50,
    })
  })

  it('the clipboard gets the passage and the citation', () => {
    expect(copyPayload('  a passage ', 'Thesis. 2020.')).toBe('a passage\n\nThesis. 2020.')
    expect(copyPayload('a passage', '  ')).toBe('a passage')
  })
})
