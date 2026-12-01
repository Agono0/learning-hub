import { describe, expect, it } from 'vitest'
import { searchPool, searchPoolIds } from '../src/exam-sim/pool-search'

const pool = [
  {
    id: 'q1',
    stem: 'ما إعراب كلمة "الكتابُ" في الجملة؟',
    options: ['مبتدأ', 'خبر'],
    tags: ['إعراب'],
    difficulty: 'easy',
  },
  {
    id: 'q2',
    stem: 'أكمل: ذهب الطالبُ الى المدرسة',
    options: ['إلى', 'الى'],
    tags: ['همزة'],
    difficulty: 'hard',
  },
  { id: 'q3', stem: 'اكتب همزة القطع في أول الكلمة', tags: ['إملاء'], difficulty: 'easy' },
]

describe('Arabic question bank search (ARE-067)', () => {
  it('finds a stem written with different hamza and alef forms', () => {
    const hits = searchPool(pool, 'اعراب')
    expect(hits[0]).toMatchObject({ id: 'q1', field: 'stem', rank: 2 })
    expect(hits[0]!.range.end).toBeGreaterThan(hits[0]!.range.start)
  })

  it('falls back to a tag, then to an option', () => {
    expect(searchPool(pool, 'املاء')[0]).toMatchObject({ id: 'q3', field: 'tag' })
    expect(searchPool(pool, 'خبر')[0]).toMatchObject({
      id: 'q1',
      field: 'option',
      optionIndex: 1,
      rank: 1,
    })
  })

  it('ignores harakat and tatweel in the query', () => {
    expect(searchPoolIds(pool, 'الكِتَابُ')).toEqual(['q1'])
  })

  it('applies the difficulty and tag filters before matching', () => {
    expect(searchPoolIds(pool, 'ا', { difficulty: 'hard' })).toEqual(['q2'])
    expect(searchPoolIds(pool, '', { tags: ['إعراب'] })).toEqual(['q1'])
    expect(searchPoolIds(pool, 'همزة', { difficulty: 'easy' })).toEqual(['q3'])
  })

  it('lists the filtered pool in order for an empty query', () => {
    const hits = searchPool(pool, '   ')
    expect(hits.map((hit) => hit.id)).toEqual(['q1', 'q2', 'q3'])
    expect(hits.every((hit) => hit.rank === 0 && hit.range.start === 0)).toBe(true)
  })

  it('returns nothing when the query is not in the pool', () => {
    expect(searchPool(pool, 'فيزياء')).toEqual([])
  })
})
