import { describe, expect, it } from 'vitest'
import { buildOutline } from '../src/outline/build'
import { countLabel, filterOutline, foldWithMap } from '../src/outline/search'
import { PDF_ITEMS } from '../src/outline/fixtures'

const built = buildOutline({ kind: 'pdf', items: PDF_ITEMS })
if (built.kind !== 'outline') throw new Error('outline')
const entries = built.entries

describe('search within the outline (OTL-003)', () => {
  it('filters live and counts what is left', () => {
    const result = filterOutline(entries, 'chapter')
    expect(result.count).toBe(2)
    expect(result.matches.map((m) => m.entry.title)).toEqual(['Chapter one', 'Chapter two'])
    expect(filterOutline(entries, '').count).toBe(entries.length)
    expect(filterOutline(entries, 'zzz').count).toBe(0)
  })

  it('marks the matched characters in the title as it is written', () => {
    const result = filterOutline(entries, 'part')
    const match = result.matches[0]
    expect(match?.entry.title).toBe('Part one')
    expect(match?.ranges).toEqual([{ start: 0, end: 4 }])
  })

  it('finds Arabic written with diacritics from a query without them, and marks the right characters', () => {
    const arabic = [
      {
        id: 'a',
        title: '\u0627\u0644\u0641\u0635\u0644 \u0627\u0644\u0623\u0648\u0644',
        depth: 0,
        page: 1,
        href: null,
        parentId: null,
        children: [],
      },
      {
        id: 'b',
        title: '\u0645\u064f\u0642\u062f\u0651\u0645\u0629',
        depth: 0,
        page: 2,
        href: null,
        parentId: null,
        children: [],
      },
    ]
    const result = filterOutline(arabic, '\u0645\u0642\u062f\u0645\u0647')
    expect(result.count).toBe(1)
    expect(result.matches[0]?.ranges).toEqual([{ start: 0, end: 7 }])
    const folded = foldWithMap('\u0645\u064f\u0642\u062f\u0651\u0645\u0629')
    expect(folded.folded).toBe('\u0645\u0642\u062f\u0645\u0647')
    expect(folded.map).toHaveLength(5)
  })

  it('the count line only exists while a query is typed', () => {
    expect(countLabel(2, 'ch')).toEqual({ key: 'l6.outline.searchCount', count: 2 })
    expect(countLabel(0, '   ')).toBeNull()
  })
})
