/** Scan to cards and capture from a selection (OCR-005, QCP-008, TXD-002 rule 9). */
import { describe, expect, it } from 'vitest'
import {
  SCAN_CANDIDATES_MAX,
  acceptCandidate,
  clozeFromScan,
  rejectCandidate,
  scanCandidates,
} from '../src/capture/scan-to-card'
import {
  OMNIBOX_KEYWORD,
  SELECTION_MAX_CHARS,
  TOAST_UNDO_MS,
  captureFromOmnibox,
  captureSelection,
  toastUndo,
  trimMessage,
} from '../src/capture/selection-capture'
import {
  MAX_CARD_FRONT,
  MAX_STRUCTURE_FRONT,
  selectionFront,
  selectionHasStructure,
} from '../src/capture/selection'

const page = [
  'Photosynthesis is defined as the process that turns light into chemical energy inside the chloroplast.',
  'Because the thylakoid membrane holds the photosystems, the light reactions there produce ATP first.',
  'Therefore the Calvin cycle fixes carbon dioxide into sugar using that ATP.',
].join(' ')

describe('a scan becomes cards (OCR-005)', () => {
  it('takes its candidates from the shared extractor, capped at ten', () => {
    const candidates = scanCandidates(page, 'p1')
    expect(candidates.length).toBeGreaterThan(0)
    expect(candidates.length).toBeLessThanOrEqual(SCAN_CANDIDATES_MAX)
    expect(candidates[0]?.pageId).toBe('p1')
    expect(candidates[0]?.id).toBe('p1-c1')
  })

  it('keeps the image region an accepted candidate came from', () => {
    const candidate = scanCandidates(page, 'p1')[0]!
    const accepted = acceptCandidate(candidate, { x: 10, y: 20, width: 300, height: 40 })
    expect(accepted).toEqual({
      front: candidate.sentence,
      source: 'scan',
      pageId: 'p1',
      region: { x: 10, y: 20, width: 300, height: 40 },
    })
  })

  it('keeps the whole sentence as the context of a cloze', () => {
    const candidate = scanCandidates(page, 'p1')[0]!
    const cloze = clozeFromScan(candidate, 'chloroplast')
    expect(cloze.back).toBe('chloroplast')
    expect(cloze.front).toContain('[...]')
    expect(cloze.sentence).toBe(candidate.sentence)
  })

  it('rejects a candidate for this page only', () => {
    const candidates = scanCandidates(page, 'p1')
    const rejected = rejectCandidate(candidates, candidates[0]!.id)
    expect(rejected.remaining).toHaveLength(candidates.length - 1)
    expect(rejected.pageOnly).toBe(true)
  })
})

describe('a selection becomes an item (QCP-008)', () => {
  it('keeps the source url and the quote', () => {
    const item = captureSelection('a quoted sentence', 'https://example.com/a')
    expect(item.kind).toBe('text')
    expect(item.sourceUrl).toBe('https://example.com/a')
    expect(item.sourceQuote).toBe('a quoted sentence')
    expect(item.trimmed).toBeNull()
  })

  it('states the limit when it has to trim', () => {
    const item = captureSelection('x'.repeat(SELECTION_MAX_CHARS + 10), 'https://a')
    expect(item.text).toHaveLength(SELECTION_MAX_CHARS)
    expect(item.trimmed).toEqual({ limitChars: SELECTION_MAX_CHARS, fullTextOffered: true })
    expect(trimMessage(SELECTION_MAX_CHARS).limitChars).toBe(SELECTION_MAX_CHARS)
  })

  it('saves text from the address bar and a link when a url follows the keyword', () => {
    expect(captureFromOmnibox('not the keyword')).toEqual({ kind: 'none', text: '' })
    expect(captureFromOmnibox(OMNIBOX_KEYWORD)).toEqual({ kind: 'none', text: '' })
    expect(captureFromOmnibox(`${OMNIBOX_KEYWORD}a thought`)).toEqual({
      kind: 'text',
      text: 'a thought',
    })
    expect(captureFromOmnibox(`${OMNIBOX_KEYWORD}https://example.com`)).toEqual({
      kind: 'link',
      text: 'https://example.com',
    })
  })

  it('offers an undo inside five seconds', () => {
    expect(toastUndo('item-1', true)).toEqual({
      itemId: 'item-1',
      removesItem: true,
      windowMs: TOAST_UNDO_MS,
    })
    expect(toastUndo('item-1', false).removesItem).toBe(false)
  })
})

describe('a structured selection keeps its structure (TXD-002 rule 9)', () => {
  it('recognises a table and a code block', () => {
    expect(selectionHasStructure('<table><tr><td>1</td></tr></table>')).toBe(true)
    expect(selectionHasStructure('<pre><code>x = 1</code></pre>')).toBe(true)
    expect(selectionHasStructure('<p>plain</p>')).toBe(false)
    expect(selectionHasStructure(null)).toBe(false)
  })

  it('builds the front from the structure when there is one', () => {
    const structured = selectionFront('ignored', '<table><tr><td>Cell</td></tr></table>')
    expect(structured.hasStructure).toBe(true)
    expect(structured.front).toContain('Cell')
  })

  it('falls back to collapsed, capped plain text', () => {
    const plain = selectionFront('  a\n\n  b  ', null)
    expect(plain).toEqual({ front: 'a b', hasStructure: false })
    const capped = selectionFront('x'.repeat(MAX_STRUCTURE_FRONT + 100), null)
    expect(capped.front).toHaveLength(MAX_CARD_FRONT)
  })
})
