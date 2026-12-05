import { describe, expect, it } from 'vitest'
import { tidyGroups, tidyPreview } from '../src/prompts/tidy'

const hl = (id: string, start: number, end: number) => ({ id, start, end })

describe('tidy suggestion (NDG-004)', () => {
  it('groups very short adjacent highlights', () => {
    const groups = tidyGroups([hl('a', 0, 5), hl('b', 6, 10), hl('c', 40, 44)])
    expect(groups).toHaveLength(1)
    expect(groups[0]!.ids).toEqual(['a', 'b'])
    expect(groups[0]!.mergedStart).toBe(0)
    expect(groups[0]!.mergedEnd).toBe(10)
  })

  it('leaves long highlights out of the suggestion', () => {
    expect(tidyGroups([hl('a', 0, 30), hl('b', 31, 60)])).toEqual([])
  })

  it('leaves short but distant highlights apart', () => {
    expect(tidyGroups([hl('a', 0, 5), hl('b', 500, 505)])).toEqual([])
  })

  it('previews what the merge would do and carries the undo', () => {
    const highlights = [hl('a', 0, 5), hl('b', 6, 10)]
    const [group] = tidyGroups(highlights)
    const preview = tidyPreview(group!, highlights)
    expect(preview.params).toEqual({ count: '2' })
    expect(preview.undo.restore).toEqual(highlights)
  })
})
