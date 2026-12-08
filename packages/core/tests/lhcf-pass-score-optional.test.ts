/**
 * #3956: a course that states no pass mark stores none.
 *
 * The schema used to carry `.default(0.8)`, so "the author chose 80%" and "nobody said anything"
 * were the same stored value and every reader inherited the guess. These tests pin the absence: a
 * mark the author states survives as given, and no mark stays absent so a reader can tell the two
 * apart and grade the course on completion only.
 */
import { describe, expect, it } from 'vitest'
import { finalExamSchema } from '../src/curriculum/lhcf/schema'

const passScore = finalExamSchema.shape.passScore

describe('the pass score field', () => {
  it('stays absent when the author states no mark', () => {
    expect(passScore.parse(undefined)).toBeUndefined()
    expect(finalExamSchema.parse({ exercises: [{ prompt: 'p', answer: 'a' }] })).not.toHaveProperty(
      'passScore',
    )
  })

  it('keeps a mark the author did state, including zero', () => {
    expect(passScore.parse(0.65)).toBe(0.65)
    expect(passScore.parse(0)).toBe(0)
    expect(passScore.parse(1)).toBe(1)
  })

  it('still refuses a mark outside 0..1', () => {
    expect(passScore.safeParse(1.2).success).toBe(false)
    expect(passScore.safeParse(-0.1).success).toBe(false)
  })
})
