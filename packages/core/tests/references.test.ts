import { describe, expect, it } from 'vitest'
import { citedSources, referenceRows, referencesMarkdown } from '../src/reading/references'

const citations = [
  {
    documentId: 'doc-b',
    meta: { title: 'Second Book', author: 'Zed', year: '2001' },
    pageLabel: 'p. 3',
  },
  {
    documentId: 'doc-a',
    meta: { title: 'First Book', author: 'Abe', year: '1999' },
    pageLabel: 'p. 7',
  },
  {
    documentId: 'doc-a',
    meta: { title: 'First Book', author: 'Abe', year: '1999' },
    pageLabel: 'p. 19',
  },
]

describe('reference list (CIT-003)', () => {
  it('a source cited twice is listed once, at its first page', () => {
    const merged = citedSources(citations)
    expect(merged.map((c) => c.documentId)).toEqual(['doc-b', 'doc-a'])
    expect(merged[1]?.pageLabel).toBe('p. 7')
  })

  it('rows are ordered by author, not by when they were cited', () => {
    expect(referenceRows(citations, 'plain').map((r) => r.documentId)).toEqual(['doc-a', 'doc-b'])
  })

  it('incomplete metadata is flagged, not dropped or padded', () => {
    const rows = referenceRows(
      [
        {
          documentId: 'doc-c',
          meta: { title: 'Untitled?', author: null, year: null },
          pageLabel: null,
        },
      ],
      'plain',
    )
    expect(rows[0]?.missing).toBe(true)
    expect(rows[0]?.text).toBe('Untitled?.')
  })

  it('Arabic and Latin sources are grouped apart and the rule is stated in the file', () => {
    const rows = referenceRows(
      [
        {
          documentId: 'ar',
          meta: { title: 'كتاب', author: 'مؤلف', year: '2010' },
          pageLabel: null,
        },
        {
          documentId: 'en',
          meta: { title: 'Book', author: 'Author', year: '2010' },
          pageLabel: null,
        },
      ],
      'plain',
    )
    expect(rows.map((r) => r.group)).toEqual(['latin', 'arabic'])
    const md = referencesMarkdown(
      [
        {
          documentId: 'ar',
          meta: { title: 'كتاب', author: 'مؤلف', year: '2010' },
          pageLabel: null,
        },
        {
          documentId: 'en',
          meta: { title: 'Book', author: 'Author', year: '2010' },
          pageLabel: null,
        },
      ],
      'plain',
      { title: 'Notebook' },
    )
    expect(md).toContain('# References: Notebook')
    expect(md).toContain('separate groups')
  })

  it('nothing cited yet is said, not an empty list', () => {
    expect(referencesMarkdown([], 'plain')).toContain('Nothing cited yet')
  })
})
