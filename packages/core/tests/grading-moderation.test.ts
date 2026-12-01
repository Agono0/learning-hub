import { describe, expect, it } from 'vitest'
import { DEFAULT_BANDS, validateScale, type CourseScale } from '../src/grading/scale'
import {
  checkMarker,
  finalMark,
  needsAdjudication,
  outstandingLine,
  viewForSecondMarker,
  type Adjudication,
  type MarkEntry,
} from '../src/grading/moderation'
import {
  heldLearnerView,
  holdFor,
  isDue,
  learnerDate,
  refusalLine,
  releaseBlockers,
  releaseStatus,
  type ReleaseRecord,
} from '../src/grading/release'

const checked = validateScale({ kind: 'percentage', bands: DEFAULT_BANDS, rounding: 'half_up' })
const scale = (checked as unknown as { scale: CourseScale }).scale
const mark = (kind: 'first' | 'second', value: number, markerId = kind): MarkEntry => ({
  submissionId: 1,
  markerId,
  kind,
  value,
  comments: `${kind} comment`,
  at: 1,
})

describe('the second marker', () => {
  it('stays blind until their own value is entered', () => {
    expect(viewForSecondMarker(mark('first', 14), null)).toEqual({
      first: null,
      comments: null,
      blind: true,
    })
    expect(viewForSecondMarker(mark('first', 14), mark('second', 12))).toEqual({
      first: 14,
      comments: 'first comment',
      blind: false,
    })
    expect(checkMarker({ markerId: 'default', learnerId: 'default' })).toMatchObject({
      ok: false,
      code: 'self_marking',
    })
    expect(
      checkMarker({ markerId: 't2', learnerId: 'default', coTeacherIds: ['t2'] }),
    ).toMatchObject({
      ok: false,
    })
  })

  it('needs an adjudicator past one band and keeps the earlier values', () => {
    expect(needsAdjudication(16, 17, 20, scale)).toMatchObject({ required: false })
    const apart = needsAdjudication(10, 17, 20, scale)
    expect(apart.required).toBe(true)
    expect(apart.sentence).toContain('10 and 17')
    expect(
      finalMark({ first: mark('first', 16), second: null, adjudication: null, maximum: 20, scale }),
    ).toMatchObject({
      value: null,
      blocked: 'second_missing',
    })
    expect(
      finalMark({
        first: mark('first', 10),
        second: mark('second', 17),
        adjudication: null,
        maximum: 20,
        scale,
      }),
    ).toMatchObject({
      value: null,
      blocked: 'disagreement',
    })
    const adjudication: Adjudication = {
      submissionId: 1,
      adjudicatorId: 'lead',
      value: 14,
      reason: 'third read',
      at: 2,
    }
    const settled = finalMark({
      first: mark('first', 10),
      second: mark('second', 17),
      adjudication,
      maximum: 20,
      scale,
    })
    expect(settled).toEqual({ value: 14, source: 'adjudicated' })
    expect(outstandingLine(settled)).toBeNull()
    expect(outstandingLine({ value: null, blocked: 'disagreement' })).toContain('adjudicator')
  })
})

describe('a release', () => {
  const record: ReleaseRecord = {
    assignmentId: 1,
    mode: 'scheduled',
    scheduledAt: 1_000,
    releasedAt: null,
    zone: 'Africa/Cairo',
    holds: [],
  }

  it('is due at the scheduled time and shows the learner a date in the course zone', () => {
    expect(isDue(record, 999)).toBe(false)
    expect(isDue(record, 1_000)).toBe(true)
    expect(releaseStatus(record, 1_000)).toBe('scheduled')
    expect(learnerDate(record.scheduledAt, 'Africa/Cairo')).toBe('1 Jan 1970')
  })

  it('holds one learner while the rest release, and names what blocks a release', () => {
    const held: ReleaseRecord = {
      ...record,
      mode: 'manual',
      holds: [{ learnerId: 'default', reason: 'checking a file', at: 5 }],
    }
    expect(holdFor(held.holds, 'default')!.reason).toBe('checking a file')
    expect(heldLearnerView(holdFor(held.holds, 'default'))).toEqual({
      released: false,
      value: null,
      reason: 'checking a file',
    })
    expect(heldLearnerView(null).value).toBeNull()
    expect(
      releaseBlockers({
        final: { value: null, blocked: 'disagreement' },
        unmarked: ['clarity'],
        holds: held.holds,
        learnerId: 'default',
      }),
    ).toEqual(['adjudication', 'unmarked_criterion', 'held'])
    expect(refusalLine(['adjudication', 'held'])).toBe(
      'Nothing released: an adjudicator has not decided, this learner is held.',
    )
    expect(refusalLine([])).toBeNull()
  })
})
