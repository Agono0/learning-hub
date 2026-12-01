import { describe, expect, it } from 'vitest'
import {
  BACKGROUND_EXPORT_BYTES,
  exportFilename,
  notesMarkdown,
  planExport,
  type ExportDoc,
} from '../src/reading/annotated-export'

const doc: ExportDoc = {
  id: 'doc-1',
  title: 'My Book!',
  sourcePath: '/books/my-book.pdf',
  sizeBytes: 1024,
}

describe('annotated export (CIT-007)', () => {
  it('the export name carries the document title', () => {
    expect(exportFilename(doc, 'flattened-pdf')).toBe('my-book-annotated.pdf')
    expect(exportFilename(doc, 'notes-epub')).toBe('my-book-notes.epub')
    expect(exportFilename({ ...doc, title: 'كتابي' }, 'flattened-pdf')).toBe('كتابي-annotated.pdf')
  })

  it('the original is never the output', () => {
    const plan = planExport(doc, [], { kind: 'flattened-pdf' })
    expect(plan.outputPath).not.toBe(doc.sourcePath)
    expect(plan.outputPath).toBe('/books/my-book-annotated.pdf')
    expect(() =>
      planExport({ ...doc, sourcePath: '/books/my-book-annotated.pdf' }, [], {
        kind: 'flattened-pdf',
      }),
    ).toThrow(/overwrite the original/)
  })

  it('hidden layers follow the reader choice, and the plan says what it dropped', () => {
    const annotations = [
      { page: 2, text: 'visible note' },
      { page: 1, text: 'hidden note', hiddenLayer: true },
    ]
    const withoutHidden = planExport(doc, annotations, { kind: 'flattened-pdf' })
    expect(withoutHidden.annotations.map((a) => a.text)).toEqual(['visible note'])
    expect(withoutHidden.hiddenDropped).toBe(true)
    const withHidden = planExport(doc, annotations, {
      kind: 'flattened-pdf',
      includeHiddenLayers: true,
    })
    expect(withHidden.annotations.map((a) => a.page)).toEqual([1, 2])
    expect(withHidden.hiddenDropped).toBe(false)
  })

  it('a large document exports in the background', () => {
    expect(planExport(doc, [], { kind: 'notes-epub' }).background).toBe(false)
    expect(
      planExport({ ...doc, sizeBytes: BACKGROUND_EXPORT_BYTES + 1 }, [], { kind: 'notes-epub' })
        .background,
    ).toBe(true)
  })

  it('the notes file groups by page and carries no book text', () => {
    const md = notesMarkdown(doc, [
      { page: 2, text: 'second page note' },
      { page: 1, text: 'first page note' },
    ])
    expect(md).toContain('# My Book!')
    expect(md.indexOf('## Page 1')).toBeLessThan(md.indexOf('## Page 2'))
    expect(notesMarkdown(doc, [])).toContain('No annotations')
  })
})
