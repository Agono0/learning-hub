import { describe, expect, it } from 'vitest'

import {
  DUPLICATE_SETS,
  duplicateFindings,
  uncheckedUniqueIndexes,
} from '../src/integrity/duplicates'

const AT = '2026-12-01T00:00:00.000Z'

describe('REL-1003 duplicate rows', () => {
  it('lists the four sets the app relies on', () => {
    expect(DUPLICATE_SETS.map((set) => set.key)).toEqual([
      'accepted-answer-per-question',
      'certificate-per-learner-course',
      'active-enrolment-per-learner-course',
      'owner-per-guild',
    ])
  })

  it('reports a group with more than one row and its age', () => {
    const findings = duplicateFindings(
      [
        {
          key: 'owner-per-guild',
          groupValue: 'g1',
          count: 2,
          earliestAt: AT,
          latestAt: '2026-12-02T00:00:00.000Z',
        },
      ],
      { constraintsPresent: ['ux_guild_owner'] },
    )
    expect(findings[0]).toMatchObject({ groupValue: 'g1', count: 2 })
    expect(findings[0]!.earliestAt).toBe(AT)
  })

  it('puts a duplicate certificate first and marks it S2', () => {
    const findings = duplicateFindings(
      [
        {
          key: 'owner-per-guild',
          groupValue: 'g1',
          count: 5,
          earliestAt: AT,
          latestAt: AT,
        },
        {
          key: 'certificate-per-learner-course',
          groupValue: 'l1:c1',
          count: 2,
          earliestAt: AT,
          latestAt: AT,
        },
      ],
      { constraintsPresent: [] },
    )
    expect(findings[0]!.key).toBe('certificate-per-learner-course')
    expect(findings[0]!.severity).toBe('S2')
  })

  it('says whether the constraint that should prevent it exists', () => {
    const group = {
      key: 'accepted-answer-per-question',
      groupValue: 'q1',
      count: 2,
      earliestAt: AT,
      latestAt: AT,
    }
    expect(
      duplicateFindings([group], { constraintsPresent: ['ux_accepted_answer'] })[0]!
        .constraintPresent,
    ).toBe(true)
    expect(duplicateFindings([group], { constraintsPresent: [] })[0]!.constraintPresent).toBe(false)
  })

  it('ignores a group of one', () => {
    expect(
      duplicateFindings(
        [{ key: 'owner-per-guild', groupValue: 'g1', count: 1, earliestAt: AT, latestAt: AT }],
        { constraintsPresent: [] },
      ),
    ).toEqual([])
  })

  it('names a unique index with no check here', () => {
    expect(uncheckedUniqueIndexes(['ux_guild_owner', 'ux_new_rule'])).toEqual(['ux_new_rule'])
  })
})
