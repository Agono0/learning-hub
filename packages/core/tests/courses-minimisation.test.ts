/** What a course never keeps about a learner (LMS-206): the list, and the field names it forbids. */
import { describe, expect, it } from 'vitest'
import {
  MINIMISATION_LINES,
  TRACKING_FIELD_NAMES,
  carriesTracking,
  minimisationLines,
  trackingFieldOf,
} from '@learning-hub/core/courses'

/** A completion record as the app writes it: a fact about finishing, never a session recording. */
const completion = {
  lessonId: 7,
  userId: 'me',
  status: 'completed',
  completedAt: 1_800_000_000_000,
}

/** The learner's own record, at the top level and in the parts a learner reads. */
const record = {
  courseId: 3,
  courseTitle: 'Drawing',
  enrolled: true,
  accessEndedAt: null,
  endReason: null,
  windowDays: 365,
  warningDue: false,
  submissions: [
    {
      id: 1,
      assignmentTitle: 'Still life',
      reference: 'R1',
      versionNo: 1,
      submittedAt: 1,
      text: 'my work',
      files: [],
      removedFromCourse: false,
      feedback: {
        total: 8,
        overallNote: 'Good',
        releasedAt: 2,
        givenBy: { teacherId: 't-nadia', name: 'Nadia' },
      },
      corrections: [],
    },
  ],
  certificate: null,
  unstaffed: false,
}

describe('the list', () => {
  it('is short, ordered, and states each promise once', () => {
    expect(minimisationLines().map((line) => line.key)).toEqual([
      'l9.keep.noTiming',
      'l9.keep.noClicks',
      'l9.keep.noDevice',
      'l9.keep.noPrediction',
      'l9.keep.noComparison',
      'l9.keep.teacherSees',
    ])
    expect(MINIMISATION_LINES).toHaveLength(6)
  })
})

describe('the guard', () => {
  it('finds no timing, clickstream, device or location field on a completion record', () => {
    expect(carriesTracking(completion)).toBe(false)
    expect(trackingFieldOf(completion)).toBeNull()
    for (const name of ['timeOnPage', 'scrollDepth', 'clickstream', 'ipAddress', 'latitude']) {
      expect(carriesTracking({ ...completion, [name]: 1 })).toBe(true)
      expect(trackingFieldOf({ ...completion, [name]: 1 })).toBe(name)
    }
  })

  it('finds no prediction or peer comparison on the learner record', () => {
    expect(carriesTracking(record)).toBe(false)
    for (const submission of record.submissions) {
      expect(carriesTracking(submission)).toBe(false)
      expect(carriesTracking(submission.feedback)).toBe(false)
      expect(carriesTracking(submission.feedback.givenBy)).toBe(false)
    }
    expect(carriesTracking({ ...record, predictedAbility: 0.8 })).toBe(true)
    expect(carriesTracking({ ...record, peerComparison: { rank: 2 } })).toBe(true)
  })

  it('names every forbidden field in one list, so a new one is a deliberate change', () => {
    expect(TRACKING_FIELD_NAMES).toContain('time_on_page')
    expect(TRACKING_FIELD_NAMES).toContain('device_fingerprint')
    expect(TRACKING_FIELD_NAMES).toContain('predicted_ability')
    expect(new Set(TRACKING_FIELD_NAMES).size).toBe(TRACKING_FIELD_NAMES.length)
  })
})
