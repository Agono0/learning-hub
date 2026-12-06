/**
 * #3956: the pass mark default lives in one place.
 *
 * The schema carried `.default(0.8)` and `packages/db/src/repos/learning.ts` repeated `0.8` beside it
 * when it fed the certificate gate. These tests pin the constant as the single source, so a reader
 * that needs the fallback can import it and the two cannot drift.
 */
import { describe, expect, it } from 'vitest'
import { PASS_SCORE_DEFAULT, finalExamSchema } from '../src/curriculum/lhcf/schema'

const passScore = finalExamSchema.shape.passScore

describe('the pass score default', () => {
  it('is the schema default and one exported constant', () => {
    expect(PASS_SCORE_DEFAULT).toBe(0.8)
    expect(passScore.parse(undefined)).toBe(PASS_SCORE_DEFAULT)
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
