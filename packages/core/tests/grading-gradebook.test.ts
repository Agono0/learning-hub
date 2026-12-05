import { describe, expect, it } from 'vitest'
import {
  courseTotal,
  itemsInPeriod,
  normaliseWeights,
  periodsOverlap,
  scoreCategory,
  weightsSum,
  weightsWarning,
  type GradeCategory,
  type GradeItem,
} from '../src/grading/gradebook'

const categories: GradeCategory[] = [
  { id: 'exercises', label: 'Exercises', weight: 40 },
  { id: 'exam', label: 'Exam', weight: 60 },
]
const items: GradeItem[] = [
  { id: 'a', label: 'A', categoryId: 'exercises', points: 18, maximum: 20 },
  { id: 'b', label: 'B', categoryId: 'exercises', points: null, maximum: 20 },
  { id: 'c', label: 'C', categoryId: 'exam', points: 40, maximum: 50 },
  { id: 'd', label: 'D', categoryId: 'exam', points: 50, maximum: 50, excluded: true },
]

describe('weights', () => {
  it('states a set that misses 100 and still normalises it', () => {
    expect(weightsSum(categories)).toBe(100)
    expect(weightsWarning(categories)).toBeNull()
    const uneven: GradeCategory[] = [
      { id: 'exercises', label: 'Exercises', weight: 30 },
      { id: 'exam', label: 'Exam', weight: 30 },
    ]
    expect(weightsWarning(uneven)).toContain('add up to 60, not 100')
    expect(normaliseWeights(uneven)).toEqual([
      { id: 'exercises', share: 50 },
      { id: 'exam', share: 50 },
    ])
  })
})

describe('the total', () => {
  it('skips a missing grade by default and counts it as zero when the course says so', () => {
    const skip = courseTotal(items, categories, 'skip')
    expect(skip.categories[0]).toMatchObject({ earned: 18, maximum: 20, counted: 1, skipped: 1 })
    const zero = courseTotal(items, categories, 'zero')
    expect(zero.categories[0]).toMatchObject({ earned: 18, maximum: 40, counted: 2, skipped: 0 })
    expect(zero.percent).toBeLessThan(skip.percent!)
    expect(skip.categories[1]).toMatchObject({ earned: 40, maximum: 50, counted: 1 })
    expect(skip.percent).toBe(84)
  })

  it('leaves an excluded item out, and reports items outside every category without weighting them', () => {
    expect(scoreCategory(items, 'skip', 'exam').earned).toBe(40)
    const loose = courseTotal(
      [...items, { id: 'e', label: 'E', categoryId: null, points: 10, maximum: 10 }],
      categories,
      'skip',
    )
    expect(loose.uncategorised).toMatchObject({ earned: 10, maximum: 10 })
    expect(loose.percent).toBe(84)
  })

  it('limits what counts to the chosen period', () => {
    const withPeriods: GradeItem[] = [
      { ...items[0]!, periodId: 'term1' },
      { ...items[2]!, periodId: 'term2' },
    ]
    const period = { id: 'term1', label: 'Term 1', from: 0, to: 100 }
    expect(itemsInPeriod(withPeriods, period)).toHaveLength(1)
    expect(itemsInPeriod(withPeriods, null)).toHaveLength(2)
    expect(periodsOverlap([period, { id: 'term2', label: 'Term 2', from: 50, to: 200 }])).toBe(true)
    expect(periodsOverlap([period, { id: 'term2', label: 'Term 2', from: 100, to: 200 }])).toBe(
      false,
    )
  })
})
