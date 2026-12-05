import { describe, expect, it } from 'vitest'
import {
  LARGE_EXPORT_ITEMS,
  runsInBackground,
  toMarkdown,
  type ExportItem,
} from '../src/reading/notes-export'

const items: ExportItem[] = [
  { id: 'b', page: 14, quote: 'second page quote', note: 'my thought', kind: 'highlight' },
  { id: 'a', page: 12, quote: 'first page quote', note: null, kind: 'highlight' },
  { id: 'c', page: 12, quote: 'a note I typed', note: null, kind: 'note' },
  { id: 'd', page: 20, quote: '', note: null, kind: 'ink', imageRef: 'ink/1.png' },
  {
    id: 'e',
    page: 20,
    quote: '\u0645\u0643\u062a\u0648\u0628',
    note: null,
    kind: 'ink',
    recognized: true,
  },
  { id: 'f', page: null, quote: 'no page here', note: null, kind: 'highlight' },
]

describe('export notes as text (ARV-008)', () => {
  it('groups by page in page order, with the citation from the caller', () => {
    const markdown = toMarkdown(items, { title: 'Thesis' })
    const headings = markdown.split('\n').filter((line) => line.startsWith('## '))
    expect(headings).toEqual(['## p. 12', '## p. 14', '## p. 20', '## No page'])
    expect(markdown.startsWith('# Notes: Thesis\n')).toBe(true)
  })

  it('a quote line comes first and the note below it', () => {
    const markdown = toMarkdown([items[0]!], { title: 'T' })
    expect(markdown).toContain('> second page quote\n\nmy thought')
  })

  it('an ink mark is an image reference with its page', () => {
    const markdown = toMarkdown([items[3]!], { title: 'T' })
    expect(markdown).toContain('![ink mark](ink/1.png)')
    expect(markdown).toContain('## p. 20')
  })

  it('recognized text is marked as recognized', () => {
    const markdown = toMarkdown([items[4]!], { title: 'T' })
    expect(markdown).toContain('_Recognized: \u0645\u0643\u062a\u0648\u0628_')
  })

  it('the header says when filters were applied', () => {
    const filtered = toMarkdown(items, { title: 'T', filters: ['Kept', 'Last 7 days'] })
    expect(filtered).toContain('_Filters applied: Kept, Last 7 days._')
    expect(toMarkdown(items, { title: 'T' })).not.toContain('Filters applied')
  })

  it('the file is UTF-8 with no byte order mark', () => {
    const markdown = toMarkdown(items, { title: 'T' })
    expect(markdown.charCodeAt(0)).not.toBe(0xfeff)
    expect(markdown.startsWith('# Notes:')).toBe(true)
    expect(markdown.endsWith('\n')).toBe(true)
  })

  it('a page label can be the document own numbering', () => {
    const markdown = toMarkdown([items[1]!], { title: 'T', pageLabel: (page) => `sheet ${page}` })
    expect(markdown).toContain('## sheet 12')
  })

  it('a large export runs in the background', () => {
    expect(LARGE_EXPORT_ITEMS).toBe(1000)
    expect(runsInBackground(1000)).toBe(false)
    expect(runsInBackground(1001)).toBe(true)
  })
})
