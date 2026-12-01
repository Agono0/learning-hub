import { describe, expect, it } from 'vitest'

import { courseAfterDeletion, groupAfterDeletion, sharedThingsLines } from '../src/deletion/shared'

describe('REL-1904 a deletion that touches other people', () => {
  it('moves a course to its earliest co-author and keeps it published', () => {
    const outcome = courseAfterDeletion(
      {
        courseId: 'c1',
        ownerId: 'u1',
        coAuthors: ['u2', 'u3'],
        learnersEnrolled: 12,
      },
      'u1',
    )
    expect(outcome.action).toBe('transfer')
    expect(outcome.newOwnerId).toBe('u2')
  })

  it('unpublishes a course with no co-author while learners are enrolled', () => {
    const outcome = courseAfterDeletion(
      { courseId: 'c2', ownerId: 'u1', coAuthors: [], learnersEnrolled: 5 },
      'u1',
    )
    expect(outcome.action).toBe('unpublish')
    expect(outcome.line).toContain('learners are enrolled')
  })

  it('deletes a course nobody is enrolled in and nobody shares', () => {
    const outcome = courseAfterDeletion(
      { courseId: 'c3', ownerId: 'u1', coAuthors: [], learnersEnrolled: 0 },
      'u1',
    )
    expect(outcome.action).toBe('delete')
  })

  it('moves a group to its co-leader, or closes it with a notice', () => {
    const transfer = groupAfterDeletion(
      { groupId: 'g1', leaderId: 'u1', coLeaders: ['u2'], memberCount: 8 },
      'u1',
    )
    expect(transfer).toMatchObject({ action: 'transfer', newLeaderId: 'u2' })

    const closed = groupAfterDeletion(
      { groupId: 'g2', leaderId: 'u1', coLeaders: [], memberCount: 8 },
      'u1',
    )
    expect(closed.action).toBe('close')
    expect(closed.notice).toContain('8 members were told')
  })

  it('lists every shared thing before confirmation', () => {
    const lines = sharedThingsLines(
      {
        sharedContentCount: 3,
        courses: [
          { courseId: 'c1', ownerId: 'u1', coAuthors: ['u2'], learnersEnrolled: 1 },
          { courseId: 'c2', ownerId: 'u1', coAuthors: [], learnersEnrolled: 0 },
        ],
        groups: [{ groupId: 'g1', leaderId: 'u1', coLeaders: [], memberCount: 4 }],
        planShareCount: 2,
        certificateCount: 1,
      },
      'u1',
    )
    expect(lines[0]).toContain('replaced identifier')
    expect(lines.join(' ')).toContain('co-author')
    expect(lines.join(' ')).toContain('plan shares are withdrawn')
    expect(lines.join(' ')).toContain('certificates stay with their course')
  })

  it('says nothing about shared things that do not exist', () => {
    const lines = sharedThingsLines(
      { sharedContentCount: 0, courses: [], groups: [], planShareCount: 0, certificateCount: 0 },
      'u1',
    )
    expect(lines).toEqual([])
  })
})
