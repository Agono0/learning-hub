import { describe, expect, it } from 'vitest'
import {
  countRegionsByKind,
  exportRegions,
  exportRegionsAsText,
  linkNote,
  dropNote,
  regionsForNote,
  searchRegions,
  unlinkNote,
  type Region,
} from '../src/zones'

const r = (over: Partial<Region>): Region => ({
  id: 'r',
  page: 1,
  label: 'Region',
  kind: 'text',
  rect: { x: 0, y: 0, w: 0.2, h: 0.2 },
  text: '',
  noteIds: [],
  ...over,
})

describe('ZNE-003 region search', () => {
  const regions = [
    r({ id: 'a', page: 3, label: 'Diagram', rect: { x: 0.4, y: 0.1, w: 0.2, h: 0.2 } }),
    r({ id: 'b', page: 1, label: 'Summary', rect: { x: 0.1, y: 0.5, w: 0.2, h: 0.2 } }),
    r({ id: 'c', page: 2, label: 'خُلاصة', rect: { x: 0.1, y: 0.1, w: 0.2, h: 0.2 } }),
  ]

  it('finds a region by a piece of its label and reports the page', () => {
    const hits = searchRegions(regions, 'diag')
    expect(hits).toHaveLength(1)
    expect(hits[0]!.region.id).toBe('a')
    expect(hits[0]!.page).toBe(3)
    expect(hits[0]!.matchedIn).toBe('label')
  })

  it('finds Arabic labels without their marks', () => {
    expect(searchRegions(regions, 'خلاصة')).toHaveLength(1)
  })

  it('finds a region by its recognised text when the label does not match', () => {
    const withText = [r({ id: 't', label: 'Note', text: 'retrieval practice' })]
    const hits = searchRegions(withText, 'retrieval')
    expect(hits[0]!.matchedIn).toBe('text')
  })

  it('orders hits by page, then down the page, then across', () => {
    // 'a' is in 'Diagram' and 'Summary' only: the Arabic label has no Latin letter in it.
    expect(searchRegions(regions, 'a').map((h) => h.region.id)).toEqual(['b', 'a'])
    const samePage = [
      r({ id: 'low', page: 1, label: 'a low', rect: { x: 0.1, y: 0.8, w: 0.1, h: 0.1 } }),
      r({ id: 'high-right', page: 1, label: 'a right', rect: { x: 0.7, y: 0.1, w: 0.1, h: 0.1 } }),
      r({ id: 'high-left', page: 1, label: 'a left', rect: { x: 0.1, y: 0.1, w: 0.1, h: 0.1 } }),
    ]
    expect(searchRegions(samePage, 'a').map((h) => h.region.id)).toEqual([
      'high-left',
      'high-right',
      'low',
    ])
  })

  it('counts regions by type', () => {
    const counts = countRegionsByKind([
      r({ kind: 'text' }),
      r({ kind: 'diagram' }),
      r({ kind: 'diagram' }),
    ])
    expect(counts).toEqual({ text: 1, diagram: 2 })
  })
})

describe('ZNE-004 region export', () => {
  const regions = [
    r({ id: 'c', page: 3, label: 'Diagram' }),
    r({ id: 'a', page: 1, label: 'Summary', rect: { x: 0.5, y: 0.1, w: 0.2, h: 0.2 } }),
    r({ id: 'b', page: 1, label: 'Note', rect: { x: 0.1, y: 0.1, w: 0.2, h: 0.2 } }),
  ]

  it('exports in reading order with a caption and alt text', () => {
    const rows = exportRegions(regions)
    expect(rows.map((row) => row.label)).toEqual(['Note', 'Summary', 'Diagram'])
    expect(rows[0]!.alt).toBe('Note on page 1')
  })

  it('exports a text list a reader can scan', () => {
    expect(exportRegionsAsText(regions)).toBe('Page 1: Note\nPage 1: Summary\nPage 3: Diagram')
  })
})

describe('ZNE-005 region links to notes', () => {
  it('links a note to a region and back again', () => {
    const linked = linkNote([r({ id: 'a' })], 'a', 'n1')
    expect(regionsForNote(linked, 'n1').map((x) => x.id)).toEqual(['a'])
    const unlinked = unlinkNote(linked, 'a', 'n1')
    expect(regionsForNote(unlinked, 'n1')).toHaveLength(0)
  })

  it('does not link the same note twice', () => {
    const once = linkNote([r({ id: 'a' })], 'a', 'n1')
    expect(linkNote(once, 'a', 'n1')[0]!.noteIds).toEqual(['n1'])
  })

  it('drops a deleted note from every region that pointed at it', () => {
    const linked = linkNote(linkNote([r({ id: 'a' }), r({ id: 'b' })], 'a', 'n1'), 'b', 'n1')
    const after = dropNote(linked, 'n1')
    expect(after.every((x) => x.noteIds.length === 0)).toBe(true)
  })
})
