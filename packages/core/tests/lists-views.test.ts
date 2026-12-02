import { describe, expect, it } from 'vitest'
import {
  applyView,
  emptyStateKey,
  keyboardAction,
  saveView,
  viewCounts,
  type ListView,
} from '../src/lists/views'
import { addItem, createList } from '../src/lists/create'

const AT = new Date('2026-12-02T09:00:00Z')
const build = (id: string, title: string, docs: string[]) =>
  docs.reduce((acc, doc) => addItem(acc, doc, AT), createList(id, title, '', AT))
const LISTS = [build('l1', 'Week 1', ['d1', 'd2']), build('l2', 'Week 2', ['d3'])]

const VIEW: ListView = { id: 'v1', name: 'Week 1', kind: 'list', value: 'l1', sort: 'listOrder' }

describe('saved views (RLE-007 rules 1 and 2)', () => {
  it('saves a new view and updates one with the same id', () => {
    const saved = saveView([], VIEW)
    expect(saved).toHaveLength(1)
    expect(saveView(saved, { ...VIEW, name: 'Renamed' })[0]!.name).toBe('Renamed')
  })

  it('filters by list and sorts by title or due day', () => {
    expect(applyView(LISTS, VIEW).map((row) => row.docId)).toEqual(['d1', 'd2'])
    const byDue = applyView(LISTS, { ...VIEW, kind: 'course', value: null, sort: 'dueDate' }, [
      { listId: 'l1', docId: 'd2', dayKey: '2026-12-04' },
    ])
    expect(byDue.map((row) => row.docId)).toEqual(['d2', 'd1', 'd3'])
  })

  it('filters a due view to one day', () => {
    const rows = applyView(LISTS, { ...VIEW, kind: 'due', value: '2026-12-04' }, [
      { listId: 'l1', docId: 'd2', dayKey: '2026-12-04' },
    ])
    expect(rows.map((row) => row.docId)).toEqual(['d2'])
  })
})

describe('counts, empty states and keyboard (RLE-007 rules 3 to 5)', () => {
  it('counts what each view holds', () => {
    expect(viewCounts(LISTS, [VIEW])).toEqual([{ id: 'v1', count: 2 }])
  })

  it('names the view in its empty state instead of showing a blank page', () => {
    expect(emptyStateKey(VIEW)).toEqual({ key: 'l6.lists.empty.list', name: 'Week 1' })
  })

  it('maps the list keys', () => {
    expect(keyboardAction('Enter')).toBe('open')
    expect(keyboardAction('j')).toBe('next')
    expect(keyboardAction('ArrowUp')).toBe('previous')
    expect(keyboardAction('Escape')).toBe('none')
  })
})
