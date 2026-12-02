import { describe, expect, it } from 'vitest'
import { QUEUE_LIMIT, nextUp } from '../src/lists/queue'
import { addItem, createList } from '../src/lists/create'

const AT = new Date('2026-12-02T09:00:00Z')
const build = (id: string, title: string, docs: string[]) =>
  docs.reduce((acc, doc) => addItem(acc, doc, AT), createList(id, title, '', AT))

const LISTS = [build('l1', 'Week 1', ['d1', 'd2']), build('l2', 'Week 2', ['d3', 'd4', 'd5', 'd6'])]

describe('order (RLE-004 rule 1)', () => {
  it('puts due readings first, then list order', () => {
    const queue = nextUp(LISTS, { due: [{ listId: 'l2', docId: 'd5', dayKey: '2026-12-03' }] })
    expect(queue[0]!.docId).toBe('d5')
    expect(queue.slice(1).map((item) => item.docId)).toEqual(['d1', 'd2', 'd3', 'd4'])
  })

  it('puts a pinned reading above a due one', () => {
    const queue = nextUp(LISTS, {
      due: [{ listId: 'l2', docId: 'd5', dayKey: '2026-12-03' }],
      pinned: ['d3'],
    })
    expect(queue[0]!.docId).toBe('d3')
    expect(queue[0]!.reason).toEqual({ key: 'l6.lists.reasonPinned' })
  })
})

describe('skip and limit (RLE-004 rules 2 and 4)', () => {
  it('drops a skipped reading from the queue without removing it from its list', () => {
    const queue = nextUp(LISTS, { skipped: ['d1'] })
    expect(queue.map((item) => item.docId)).not.toContain('d1')
    expect(LISTS[0]!.items.map((item) => item.docId)).toContain('d1')
  })

  it('holds five by default and takes a limit', () => {
    expect(nextUp(LISTS)).toHaveLength(QUEUE_LIMIT)
    expect(nextUp(LISTS, { limit: 2 })).toHaveLength(2)
  })
})

describe('reasons (RLE-004 rule 5)', () => {
  it('says why each row is there', () => {
    const queue = nextUp(LISTS, { due: [{ listId: 'l1', docId: 'd2', dayKey: '2026-12-04' }] })
    expect(queue.find((item) => item.docId === 'd2')!.reason).toEqual({
      key: 'l6.lists.reasonDue',
      dayKey: '2026-12-04',
    })
    expect(queue.find((item) => item.docId === 'd1')!.reason).toEqual({
      key: 'l6.lists.reasonOrder',
      listTitle: 'Week 1',
    })
  })
})
