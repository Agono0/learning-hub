import { describe, expect, it } from 'vitest'
import { createExcerpt } from '../src/excerpts/create'
import { exportCollection, exportFileName, isPrivateTag, publicTags } from '../src/excerpts/export'
import type { ExportExcerpt } from '../src/excerpts/export'

const doc = 'The quick brown fox jumps over the lazy dog'
const start = doc.indexOf('lazy dog')
const made = createExcerpt({
  id: 'e1',
  docId: 'd1',
  doc,
  start,
  end: start + 8,
  pageLabel: 'p. 7',
  createdAt: 1,
})
if (made.kind !== 'ok') throw new Error('fixture failed')

const items: ExportExcerpt[] = [
  { excerpt: made.excerpt, comment: 'mine', tags: ['ethics', 'private:therapy'] },
]

const collection = { id: 'c1', name: 'Ethics: notes', order: ['e1'] }

describe('export (QTA-008)', () => {
  it('writes valid markdown with the source and the comment when asked', () => {
    const md = exportCollection(collection, items, { format: 'markdown', includeComments: true })
    expect(md).toContain('> lazy dog')
    expect(md).toContain('Source: d1 (p. 7)')
    expect(md).toContain('mine')
  })

  it('leaves the comment out when it was not asked for', () => {
    const md = exportCollection(collection, items, { format: 'markdown', includeComments: false })
    expect(md).not.toContain('mine')
  })

  it('never writes a private tag', () => {
    const md = exportCollection(collection, items, { format: 'markdown', includeComments: true })
    expect(md).not.toContain('private:therapy')
    expect(md).toContain('#ethics')
  })

  it('recognises a private tag regardless of case and padding', () => {
    expect(isPrivateTag(' PRIVATE:health ')).toBe(true)
    expect(publicTags(['a', 'private:b'])).toEqual(['a'])
  })

  it('exports text form with the quote in quotation marks', () => {
    const text = exportCollection(collection, items, { format: 'text', includeComments: false })
    expect(text).toContain('"lazy dog" (p. 7)')
  })

  it('names the file from the collection, safely', () => {
    expect(exportFileName(collection, 'markdown')).toBe('Ethics-notes.md')
    expect(exportFileName({ id: 'c', name: '   ', order: [] }, 'text')).toBe('quotes.txt')
  })
})
