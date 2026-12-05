import { describe, expect, it } from 'vitest'
import { listFilename, listToMarkdown, shareNeedsConfirm, sharePreview } from '../src/lists/export'
import { addItem, createList, setItemNote } from '../src/lists/create'

const AT = new Date('2026-12-02T09:00:00Z')
const build = () => {
  let list = addItem(addItem(createList('l1', 'قائمة القراءة', 'ملاحظة', AT), 'd1', AT), 'd2', AT)
  list = setItemNote(list, 'd1', 'read twice', AT)
  return list
}

describe('the export (RLE-006 rules 1 and 2)', () => {
  it('carries the title, the note and each reading with its own line', () => {
    const text = listToMarkdown(build())
    expect(text.split('\n')[0]).toBe('# قائمة القراءة')
    expect(text).toContain('ملاحظة')
    expect(text).toContain('1. d1 — read twice')
    expect(text).toContain('2. d2')
  })

  it('names each document when the caller knows its title', () => {
    const titles = (docId: string) => (docId === 'd1' ? 'The River and Its Delta' : undefined)
    const text = listToMarkdown(build(), { titles })
    expect(text).toContain('1. The River and Its Delta — read twice')
    // An id with no known title keeps the id rather than an empty line.
    expect(text).toContain('2. d2')
  })

  it('can leave the per reading lines out, and never carries annotations', () => {
    const text = listToMarkdown(build(), { includeItemNotes: false })
    expect(text).not.toContain('read twice')
    expect(text).not.toContain('highlight')
  })
})

describe('names and sharing (RLE-006 rules 3 to 5)', () => {
  it('names the file from the title, Arabic kept as written', () => {
    expect(listFilename(build())).toBe('قائمة القراءة.md')
    expect(listFilename(createList('x', 'A/B: notes', '', AT))).toBe('A-B- notes.md')
  })

  it('always asks before sharing', () => {
    expect(shareNeedsConfirm(build())).toBe(true)
  })

  it('previews the text and the file name before anything leaves', () => {
    const preview = sharePreview(build(), { format: 'text' })
    expect(preview.filename).toBe('قائمة القراءة.txt')
    expect(preview.count).toBe(2)
  })
})
