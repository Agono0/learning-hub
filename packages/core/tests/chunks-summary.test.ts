import { describe, expect, it } from 'vitest'
import { fillTemplate, searchNotes, summaryPrompt, summaryRows } from '../src/chunks/summary'

const parts = [
  { id: 'A', name: 'Introduction' },
  { id: 'B', name: 'Methods' },
]

describe('part notes summary (18.61 TKN-004)', () => {
  it('asks a question rather than labelling a field', () => {
    expect(summaryPrompt()).toEqual({ key: 'l7c.chunks.summaryPrompt' })
  })

  it('a part with no note has no text, rather than an empty string', () => {
    expect(summaryRows(parts, [{ partId: 'A', text: 'Setting up', private: false }])).toEqual([
      { partId: 'A', name: 'Introduction', text: 'Setting up' },
      { partId: 'B', name: 'Methods', text: null },
    ])
    expect(summaryRows(parts, [{ partId: 'A', text: '   ', private: false }])[0]!.text).toBeNull()
  })

  it('fills the template with the part it is about', () => {
    expect(fillTemplate('{name} ({start}-{end})', { name: 'Methods', start: 31, end: 70 })).toBe(
      'Methods (31-70)',
    )
  })

  it('finds a note written with tashkeel from a query typed without it', () => {
    const notes = [
      { partId: 'A', text: 'مُقَدِّمة في القراءة', private: false },
      { partId: 'B', text: 'الطريقة', private: false },
    ]
    expect(searchNotes(notes, 'مقدمة').map((note) => note.partId)).toEqual(['A'])
    expect(searchNotes(notes, 'الطريقه').map((note) => note.partId)).toEqual([])
  })

  it('an empty query keeps every note', () => {
    const notes = [{ partId: 'A', text: 'x', private: false }]
    expect(searchNotes(notes, '  ')).toEqual(notes)
  })
})
