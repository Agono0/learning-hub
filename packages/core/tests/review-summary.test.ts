import { describe, expect, it } from 'vitest'
import {
  LARGE_SUMMARY_ITEMS,
  runsInBackground,
  summaryCount,
  summaryGroups,
  toMarkdown,
  type SummaryMark,
} from '../src/reading/review-summary'

const author = { reviewerId: 'a', name: 'Mona', color: 'teal' as const }

const marks: SummaryMark[] = [
  { id: 'm2', page: 2, number: 2, quote: 'second page quote', status: 'open', note: null, author },
  {
    id: 'm1',
    page: 1,
    number: 1,
    quote: 'first quote',
    status: 'accepted',
    note: 'my note',
    author,
  },
  { id: 'm3', page: 1, number: 3, quote: 'later on page one', status: 'done', note: null, author },
]

const label = (status: string) => status.toUpperCase()

describe('review summary', () => {
  it('groups by page in document order and orders items by pin number', () => {
    const groups = summaryGroups(marks, { shared: true })
    expect(groups.map((group) => group.page)).toEqual([1, 2])
    expect(groups[0].items.map((item) => item.number)).toEqual([1, 3])
    expect(summaryCount(groups)).toBe(3)
  })

  it('applies the status filter the list was using', () => {
    const groups = summaryGroups(marks, { statuses: ['open', 'done'], shared: true })
    expect(groups.map((group) => group.page)).toEqual([1, 2])
    expect(groups[0].items.map((item) => item.id)).toEqual(['m3'])
  })

  it('names authors only when the review is shared', () => {
    expect(summaryGroups(marks, { shared: true })[0].items[0].authorName).toBe('Mona')
    expect(summaryGroups(marks, { shared: false })[0].items[0].authorName).toBeNull()
  })

  it('writes a printable file with page headings, numbers, statuses and notes', () => {
    const body = toMarkdown(summaryGroups(marks, { shared: true }), {
      title: 'Review',
      label,
    })
    expect(body).toContain('# Review')
    expect(body).toContain('## Page 1')
    expect(body).toContain('- **1** [ACCEPTED] first quote - Mona')
    expect(body).toContain('  > my note')
    expect(body.indexOf('## Page 1')).toBeLessThan(body.indexOf('## Page 2'))
  })

  it('says in the file when it covers only some statuses', () => {
    const body = toMarkdown(summaryGroups(marks, { statuses: ['open'], shared: true }), {
      title: 'Review',
      statuses: ['open'],
      label,
      filterNote: (statuses) => `Only: ${statuses.join(', ')}`,
    })
    expect(body).toContain('Only: open')
    expect(body).not.toContain('first quote')
  })

  it('builds a large summary in the background instead of during a render', () => {
    expect(runsInBackground(LARGE_SUMMARY_ITEMS)).toBe(false)
    expect(runsInBackground(LARGE_SUMMARY_ITEMS + 1)).toBe(true)
  })
})
