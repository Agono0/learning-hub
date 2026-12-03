import { describe, expect, it } from 'vitest'
import {
  CHECKLIST_MAX_ID_CHARS,
  CHECKLIST_MAX_ITEMS,
  addChecklistItem,
  checkChecklistValue,
  checklistLabel,
  checklistProgress,
  moveChecklistItem,
  setChecklistItemDone,
  type ChecklistItem,
} from '../src/databases/checklist-value'
import { DatabaseError } from '../src/databases/types'

const item = (id: string, done = false, text = `item ${id}`): ChecklistItem => ({ id, text, done })

function refusal(fn: () => unknown): string {
  try {
    fn()
  } catch (error) {
    expect(error).toBeInstanceOf(DatabaseError)
    return (error as DatabaseError).code
  }
  throw new Error('expected a refusal')
}

describe('checklist values (DBS-015.2)', () => {
  it('accepts a list of id, text and done, and returns a fresh copy', () => {
    const input = [item('a', true), item('b')]
    const checked = checkChecklistValue(input)
    expect(checked).toEqual(input)
    expect(checked).not.toBe(input)
  })

  it('accepts an empty list', () => {
    expect(checkChecklistValue([])).toEqual([])
  })

  it('refuses anything that is not a list of items', () => {
    for (const bad of [null, 'a', 3, {}, [null], ['x'], [[]]]) {
      expect(refusal(() => checkChecklistValue(bad))).toBe('invalid_value')
    }
  })

  it('refuses an item with a missing, empty or over-long id', () => {
    expect(refusal(() => checkChecklistValue([{ text: 'x', done: false }]))).toBe('invalid_value')
    expect(refusal(() => checkChecklistValue([item('')]))).toBe('invalid_value')
    expect(refusal(() => checkChecklistValue([item('x'.repeat(CHECKLIST_MAX_ID_CHARS + 1))]))).toBe(
      'invalid_value',
    )
    expect(checkChecklistValue([item('x'.repeat(CHECKLIST_MAX_ID_CHARS))])).toHaveLength(1)
  })

  it('refuses a done flag that is not true or false', () => {
    expect(refusal(() => checkChecklistValue([{ id: 'a', text: 'x', done: 'yes' }]))).toBe(
      'invalid_value',
    )
    expect(refusal(() => checkChecklistValue([{ id: 'a', text: 'x' }]))).toBe('invalid_value')
  })

  it('refuses a field the list does not define', () => {
    expect(
      refusal(() => checkChecklistValue([{ id: 'a', text: 'x', done: false, due: 'x' }])),
    ).toBe('invalid_value')
  })

  it('refuses duplicate ids', () => {
    expect(refusal(() => checkChecklistValue([item('a'), item('a', true)]))).toBe('invalid_value')
  })

  it('refuses more items than the limit and accepts exactly the limit', () => {
    const full = Array.from({ length: CHECKLIST_MAX_ITEMS }, (_, i) => item(`i${i}`))
    expect(checkChecklistValue(full)).toHaveLength(CHECKLIST_MAX_ITEMS)
    expect(refusal(() => checkChecklistValue([...full, item('extra')]))).toBe('invalid_value')
  })

  it('refuses item text over 100 KB', () => {
    const big = 'x'.repeat(100001)
    expect(refusal(() => checkChecklistValue([item('a', false, big)]))).toBe('invalid_value')
  })
})

describe('progress as a rollup source', () => {
  it('reports done over total and a rounded percent', () => {
    expect(checklistProgress([])).toEqual({ done: 0, total: 0, percent: 0 })
    expect(checklistProgress([item('a', true), item('b')])).toEqual({
      done: 1,
      total: 2,
      percent: 50,
    })
    expect(checklistProgress([item('a', true), item('b'), item('c')])).toEqual({
      done: 1,
      total: 3,
      percent: 33,
    })
    expect(checklistProgress([item('a', true), item('b', true), item('c')])).toMatchObject({
      done: 2,
      total: 3,
      percent: 67,
    })
    expect(checklistProgress([item('a', true)])).toEqual({ done: 1, total: 1, percent: 100 })
  })
})

describe('changing a checklist', () => {
  const list = [item('a'), item('b', true), item('c')]

  it('adds an item at the end, not done, and leaves the original alone', () => {
    const next = addChecklistItem(list, { id: 'd', text: 'new' })
    expect(next.at(-1)).toEqual({ id: 'd', text: 'new', done: false })
    expect(list).toHaveLength(3)
  })

  it('refuses to add an item with an id already in the list', () => {
    expect(refusal(() => addChecklistItem(list, { id: 'a', text: 'again' }))).toBe('invalid_value')
  })

  it('sets one item done or not done, and leaves the others as they were', () => {
    const done = setChecklistItemDone(list, 'a', true)
    expect(done.map((i) => i.done)).toEqual([true, true, false])
    const undone = setChecklistItemDone(list, 'b', false)
    expect(undone.map((i) => i.done)).toEqual([false, false, false])
    expect(list.map((i) => i.done)).toEqual([false, true, false])
  })

  it('refuses to toggle an id the list does not have', () => {
    expect(refusal(() => setChecklistItemDone(list, 'zz', true))).toBe('invalid_value')
  })

  it('moves an item to a new position, in both directions', () => {
    expect(moveChecklistItem(list, 0, 2).map((i) => i.id)).toEqual(['b', 'c', 'a'])
    expect(moveChecklistItem(list, 2, 0).map((i) => i.id)).toEqual(['c', 'a', 'b'])
    expect(moveChecklistItem(list, 1, 1).map((i) => i.id)).toEqual(['a', 'b', 'c'])
    expect(list.map((i) => i.id)).toEqual(['a', 'b', 'c'])
  })

  it('refuses a move from or to a position outside the list instead of clamping it', () => {
    expect(refusal(() => moveChecklistItem(list, -1, 0))).toBe('invalid_value')
    expect(refusal(() => moveChecklistItem(list, 3, 0))).toBe('invalid_value')
    expect(refusal(() => moveChecklistItem(list, 0, 3))).toBe('invalid_value')
    expect(refusal(() => moveChecklistItem(list, 0.5, 1))).toBe('invalid_value')
    expect(refusal(() => moveChecklistItem([], 0, 0))).toBe('invalid_value')
  })
})

describe('progress text', () => {
  it('writes the count in English', () => {
    expect(checklistLabel({ done: 2, total: 5, percent: 40 }, 'en')).toBe('2 of 5 done')
    expect(checklistLabel({ done: 0, total: 0, percent: 0 }, 'en')).toBe('No items')
  })

  it('writes the count in Arabic script, and does not mix in English words', () => {
    const text = checklistLabel({ done: 2, total: 5, percent: 40 }, 'ar')
    expect(text).toMatch(/[؀-ۿ]/)
    expect(text).not.toMatch(/done|of/)
    expect(checklistLabel({ done: 0, total: 0, percent: 0 }, 'ar')).toMatch(/[؀-ۿ]/)
  })
})
