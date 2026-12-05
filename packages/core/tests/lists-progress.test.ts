import { describe, expect, it } from 'vitest'
import { BAR_CELLS, listProgress, progressText, resetProgress } from '../src/lists/progress'
import { addItem, createList } from '../src/lists/create'

const AT = new Date('2026-12-02T09:00:00Z')
const list = ['d1', 'd2', 'd3', 'd4'].reduce(
  (acc, id) => addItem(acc, id, AT),
  createList('l1', 'A', '', AT),
)

const PROGRESS = [
  { docId: 'd1', finished: true, pagesRead: 10, pages: 10 },
  { docId: 'd2', finished: true, pagesRead: 5, pages: 10 },
  { docId: 'd3', finished: false, pagesRead: 0, pages: 10 },
  { docId: 'd4', finished: false, pagesRead: 0, pages: 10, excluded: true },
]

describe('progress (RLE-002 rules 1 to 3)', () => {
  it('counts finished over the documents that count, and pages alongside', () => {
    const view = listProgress(list, PROGRESS)
    expect(view.counted).toBe(3)
    expect(view.finished).toBe(2)
    expect(view.percent).toBe(67)
    expect(view.pagesRead).toBe(15)
    expect(view.bar).toHaveLength(BAR_CELLS)
  })

  it('draws the bar from the same fraction the number uses', () => {
    const view = listProgress(list, PROGRESS)
    expect(view.bar.split('').filter((cell) => cell === '█')).toHaveLength(
      Math.round(view.fraction * BAR_CELLS),
    )
  })

  it('returns nothing at all when the reader hid progress', () => {
    expect(listProgress(list, PROGRESS, { hidden: true }).bar).toBe('')
  })

  it('names the count in words', () => {
    expect(progressText(listProgress(list, PROGRESS))).toEqual({
      key: 'l6.lists.progress',
      finished: 2,
      counted: 3,
    })
  })
})

describe('excluded and resets (RLE-002 rules 4 and 5)', () => {
  it('leaves an excluded document out of both numbers rather than counting it as unfinished', () => {
    const withoutExclusion = listProgress(
      list,
      PROGRESS.map((entry) => ({ ...entry, excluded: false })),
    )
    expect(withoutExclusion.counted).toBe(4)
    expect(withoutExclusion.percent).toBe(50)
  })

  it('resets only the documents it is given', () => {
    const reset = resetProgress(PROGRESS, ['d1'])
    expect(reset[0]).toMatchObject({ finished: false, pagesRead: 0 })
    expect(reset[1]!.finished).toBe(true)
  })
})
