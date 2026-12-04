/**
 * What counts as an oral reply (S40).
 *
 * The sitting reads its oral answers after mount. A reply that arrives without `oralSectionIds` used
 * to be stored anyway, and the next question draw called `.includes` on the missing list and took the
 * whole paper down. The rule now has a name, and this pins it: the section list and the answer list
 * are what make a reply usable, and anything else leaves the sitting exactly as it was.
 */
import { describe, expect, it } from 'vitest'
import { isOralReply } from '../../src/components/exam-profiles/ExamSittingStudio'

const usable = { oralSectionIds: ['section-1'], answers: [] }

describe('an oral reply', () => {
  it('is usable only when it carries both lists', () => {
    expect(isOralReply(usable)).toBe(true)
    expect(isOralReply({ ...usable, oralSectionIds: [] })).toBe(true)
  })

  it('is not a reply when the section list is missing or the wrong shape', () => {
    expect(isOralReply({ answers: [] })).toBe(false)
    expect(isOralReply({ ...usable, oralSectionIds: 'section-1' })).toBe(false)
    expect(isOralReply({ oralSectionIds: ['section-1'] })).toBe(false)
  })

  it('is not a reply when there is no body at all', () => {
    expect(isOralReply(null)).toBe(false)
    expect(isOralReply(undefined)).toBe(false)
  })
})
