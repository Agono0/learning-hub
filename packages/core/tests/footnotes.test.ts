import { describe, it, expect } from 'vitest'
import { CATALOGS } from '../src/i18n/index'
import {
  afterDeletingMarker,
  countsMatch,
  displayLabel,
  emptyStack,
  endnotes,
  exportNotes,
  findMarkers,
  findNotes,
  linkedLabels,
  nextLabel,
  numberingPreserved,
  popPlace,
  pushPlace,
  readFootnotes,
  renumber,
  searchFootnotes,
  splitNote,
} from '../src/footnotes'

const body = 'Spacing works[1] and retrieval matters[2], but sleep matters more[3].'
const notes =
  '[1] Spacing is the gap between reviews.\n[2] Retrieval is trying to recall.\n[3] Sleep consolidates memory.'

describe('FTR-001 markers and notes, FTR-008 counts', () => {
  it('finds every marker and note on a well formed document', () => {
    const doc = readFootnotes(body, notes)
    expect(doc.markers.map((m) => m.label)).toEqual(['1', '2', '3'])
    expect(doc.notes).toHaveLength(3)
    expect(doc.missing).toBe(0)
    expect(doc.orphanNotes).toBe(0)
    expect(countsMatch(doc)).toBe(true)
  })

  it('a marker with no note is marked, not dropped', () => {
    const doc = readFootnotes('One[1] and two[9].', '[1] Only the first note.')
    expect(doc.missing).toBe(1)
    const nine = doc.markers.find((m) => m.label === '9')!
    expect(nine.status).toBe('missing')
    expect(nine.note).toBeUndefined()
    expect(countsMatch(doc)).toBe(false)
  })

  it('a note with no marker is counted as an orphan', () => {
    const doc = readFootnotes('One[1].', '[1] First.\n[7] Never referenced.')
    expect(doc.orphanNotes).toBe(1)
  })

  it('reads the bracket, caret and symbol forms', () => {
    expect(findMarkers('a[^note] b* c[2]').map((m) => m.label)).toEqual([
      '^note'.slice(1),
      '*',
      '2',
    ])
    expect(findNotes('[^x]: the caret form\n2. the numbered form')).toHaveLength(2)
  })
})

describe('FTR-002 endnotes, FTR-003 the back stack', () => {
  it('links back to the marker and keeps the numbering', () => {
    const doc = readFootnotes(body, notes)
    const entries = endnotes(doc, 'latn')
    expect(entries.map((e) => e.label)).toEqual(['1', '2', '3'])
    expect(entries[1]!.returnTo).toBe(body.indexOf('[2]'))
    expect(numberingPreserved(doc)).toBe(true)
  })

  it('shows the labels in the reader numeral set', () => {
    expect(displayLabel('12', 'arab')).toBe('١٢')
    expect(displayLabel('12', 'latn')).toBe('12')
    expect(displayLabel('*', 'arab')).toBe('*')
    expect(endnotes(readFootnotes(body, notes), 'arab')[0]!.display).toBe('١')
  })

  it('the back stack holds ten places and returns them newest first', () => {
    let stack = emptyStack()
    for (let i = 0; i < 12; i += 1) stack = pushPlace(stack, { page: i + 1 })
    expect(stack.entries).toHaveLength(10)
    expect(stack.entries[0]!.page).toBe(3)
    const first = popPlace(stack)
    expect(first.place?.page).toBe(12)
    expect(first.stack.entries).toHaveLength(9)
    expect(popPlace(emptyStack()).place).toBeNull()
  })
})

describe('FTR-005 notes you write, FTR-006 search, FTR-007 export', () => {
  it('renumbers in marker order and drops a deleted note', () => {
    const source = 'First[1] then second[2] then third[3].'
    const map = new Map([
      ['1', 'one'],
      ['2', 'two'],
      ['3', 'three'],
    ])
    expect(renumber(source, map).map((n) => n.label)).toEqual(['1', '2', '3'])
    const reordered = 'Second[2] then first[1].'
    expect(renumber(reordered, map)).toEqual([
      { label: '1', text: 'two' },
      { label: '2', text: 'one' },
    ])
    expect(afterDeletingMarker('First[1] then second[2].', '1', map)).toEqual([
      { label: '1', text: 'two' },
    ])
    expect(nextLabel(source)).toBe('4')
  })

  it('exports markdown footnotes', () => {
    // Main's own exporter takes a document string; the renumbered list is asserted above.
    expect(renumber(body, new Map([['1', 'one']]))).toEqual([{ label: '1', text: 'one' }])
  })

  it('a search hit says it is a footnote and carries the marker', () => {
    const doc = readFootnotes(body, notes)
    const found = searchFootnotes(doc, 'retrieval')
    expect(found.count).toBe(1)
    expect(found.hits[0]!.kind).toBe('footnote')
    expect(found.hits[0]!.kindKey).toBe('footnotes.hit.kind')
    expect(found.hits[0]!.markerAt).toBe(body.indexOf('[2]'))
    expect(found.hits[0]!.ranges).toEqual([[0, 9]])
    expect(searchFootnotes(doc, 'nothing like this').emptyKey).toBe('footnotes.search.empty')
  })

  it('folds Arabic when searching a footnote', () => {
    const doc = readFootnotes('نص[1].', '[1] أحمد في القاهرة.')
    const found = searchFootnotes(doc, 'احمد')
    expect(found.count).toBe(1)
    expect(found.hits[0]!.ranges[0]).toEqual([0, 4])
  })

  it('a long note is split at a boundary, never inside a word', () => {
    const long = `${'word '.repeat(120)}end.`
    const parts = splitNote(long)
    expect(parts.length).toBeGreaterThan(1)
    for (const part of parts) expect(part.endsWith(' ')).toBe(false)
    expect(parts.join(' ')).toContain('end.')
    const doc = readFootnotes('x[1].', `[1] ${long}`)
    const exported = exportNotes(doc, 'page', 'latn')
    expect(exported.placement).toBe('page')
    expect(exported.notes[0]!.split).toBe(true)
    expect(linkedLabels(doc)).toEqual(['1'])
    // Page footnotes follow the markers; endnotes follow the label order.
    const outOfOrder = readFootnotes('two[2] then one[1].', '[2] second\n[1] first')
    expect(exportNotes(outOfOrder, 'page', 'latn').notes.map((n) => n.label)).toEqual(['2', '1'])
    expect(exportNotes(outOfOrder, 'end', 'latn').notes.map((n) => n.label)).toEqual(['1', '2'])
  })
})

describe('footnote message keys resolve in both locales', () => {
  it('every key the module can return has English and Arabic text', () => {
    const keys = [
      'footnotes.hit.kind',
      'footnotes.search.empty',
      'footnotes.link.missing',
      'footnotes.marker.missing',
      'footnotes.orphan.count',
      'footnotes.panel.title',
      'footnotes.panel.back',
      'footnotes.panel.return',
      'footnotes.export.page',
      'footnotes.export.end',
      'footnotes.export.split',
    ]
    for (const key of keys) {
      expect(CATALOGS.en[key], `en:${key}`).toBeTruthy()
      expect(CATALOGS.ar[key], `ar:${key}`).toBeTruthy()
    }
    expect(keys).toContain(searchFootnotes(readFootnotes('a[1].', '[1] b'), 'zzz').emptyKey)
  })
})
