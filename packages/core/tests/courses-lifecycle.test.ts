/** Retiring keeps the row, hides it from discovery, and a track keeps its order (LMS-176, LMS-178, LMS-179). */
import { describe, expect, it } from 'vitest'
import {
  canSkip,
  enrolmentRefusal,
  inDiscovery,
  isRetired,
  retire,
  retireReasonKey,
  trackCompletion,
  trackIsRetired,
  trackOrder,
  unretire,
  validateRetire,
  type CourseLifecycle,
  type TrackCourse,
} from '../src/courses/lifecycle'
import { copyManifest, copySlug, planCopy, type CopySource } from '../src/courses/copy'
import { checkSlugChange, importTarget, slugOwner, type SlugHolder } from '../src/courses/lifecycle'

const now = Date.UTC(2026, 0, 10, 9, 0, 0)
const live: CourseLifecycle = {
  courseId: 'c1',
  retiredAt: null,
  retiredReason: null,
  retiredBy: null,
}

describe('retiring a course', () => {
  it('keeps the row and records a reason, a date and who retired it', () => {
    const retired = retire(live, { reason: 'replaced', by: 'owner', now })
    expect(retired.retiredAt).toBe(now)
    expect(retired.retiredReason).toBe('replaced')
    expect(retired.retiredBy).toBe('owner')
    expect(isRetired(retired)).toBe(true)
    expect(retired.courseId).toBe('c1')
  })

  it('requires a reason and refuses retiring twice', () => {
    expect(validateRetire({ lifecycle: live, reason: '' })).toEqual({ code: 'reason_required' })
    expect(validateRetire({ lifecycle: live, reason: 'merged' })).toBeNull()
    const retired = retire(live, { reason: 'merged', by: 'owner', now })
    expect(validateRetire({ lifecycle: retired, reason: 'merged' })).toEqual({
      code: 'already_retired',
    })
  })

  it('drops out of discovery and refuses enrolment with a plain code', () => {
    const retired = retire(live, { reason: 'outdated', by: 'owner', now })
    const courses = [
      { courseId: 'c1', lifecycle: live },
      { courseId: 'c2', lifecycle: retired },
    ]
    expect(inDiscovery(courses).map((course) => course.courseId)).toEqual(['c1'])
    expect(enrolmentRefusal(retired)).toEqual({ ok: false, code: 'course_retired' })
    expect(enrolmentRefusal(live)).toEqual({ ok: true })
  })

  it('un-retires and restores discovery and enrolment', () => {
    const retired = retire(live, { reason: 'seasonal', by: 'owner', now })
    const back = unretire(retired)
    expect(isRetired(back)).toBe(false)
    expect(enrolmentRefusal(back)).toEqual({ ok: true })
    expect(retireReasonKey('seasonal')).toBe('l9.life.reason.seasonal')
  })
})

describe('a track with a retired course', () => {
  const retired = retire({ ...live, courseId: 'c2' }, { reason: 'merged', by: 'owner', now })
  const courses: TrackCourse[] = [
    { courseId: 'c1', position: 1, lifecycle: live },
    { courseId: 'c2', position: 2, lifecycle: retired },
    { courseId: 'c3', position: 3, lifecycle: { ...live, courseId: 'c3' } },
  ]

  it('keeps every course in its position with a marker on the retired one', () => {
    const order = trackOrder(courses)
    expect(order.map((course) => course.courseId)).toEqual(['c1', 'c2', 'c3'])
    expect(order.map((course) => course.marker)).toEqual([null, 'retired', null])
  })

  it('lets a learner skip a retired course they have not started', () => {
    expect(canSkip(courses[1]!, false)).toBe(true)
    expect(canSkip(courses[1]!, true)).toBe(false)
    expect(canSkip(courses[0]!, false)).toBe(false)
  })

  it('counts a skip as satisfied and states it in the completion line', () => {
    const withSkip = courses.map((course) =>
      course.courseId === 'c2' ? { ...course, skipped: true } : course,
    )
    const summary = trackCompletion(withSkip, ['c1', 'c3'])
    expect(summary.complete).toBe(true)
    expect(summary.skipped).toBe(1)
    expect(summary.line).toContain('skipped after retirement')
  })

  it('is itself retired when every course is retired', () => {
    expect(trackIsRetired(courses)).toBe(false)
    expect(trackIsRetired([{ ...courses[1]! }])).toBe(true)
  })
})

describe('copying a course', () => {
  const source: CopySource = {
    courseId: 'c1',
    title: 'Drawing',
    slug: 'drawing',
    deckId: 4,
    retired: true,
    lessonCount: 9,
    cardCount: 30,
    learnerCount: 3,
    submissionCount: 7,
    copyCount: 0,
  }

  it('brings the structure as it stood and never a learner record', () => {
    const manifest = copyManifest(source)
    expect(manifest.lessons).toBe(9)
    expect(manifest.cards).toBe(30)
    expect(manifest.learners).toBe(0)
    expect(manifest.submissions).toBe(0)
    const plan = planCopy(source, ['drawing'])
    expect(plan.leaves).toContain('submissions')
    expect(plan.line).toContain('never do')
  })

  it('gets its own slug, its own deck and starts as a draft with no learners', () => {
    const plan = planCopy(source, ['drawing'])
    expect(plan.slug).toBe('drawing-2')
    expect(plan.deck).toBe('new')
    expect(plan.state).toBe('draft')
    expect(plan.learnerCount).toBe(0)
    expect(plan.copiedFromId).toBe('c1')
    expect(copySlug('drawing', ['drawing', 'drawing-2'], 'x')).toBe('drawing-3')
  })

  it('copies a retired source into an active draft', () => {
    const plan = planCopy(source, [])
    expect(source.retired).toBe(true)
    expect(plan.state).toBe('draft')
    expect(plan.copiesOfSource).toBeUndefined()
  })
})

describe('slugs after a copy or a retirement (LMS-179)', () => {
  const holders: SlugHolder[] = [
    { courseId: 'c1', slug: 'drawing', title: 'Drawing', retired: false },
    { courseId: 'c2', slug: 'old-drawing', title: 'Old drawing', retired: true },
  ]

  it('keeps a retired slug held, so a working link never points at another course', () => {
    expect(slugOwner(holders, 'old-drawing')?.courseId).toBe('c2')
    expect(slugOwner(holders, 'nothing')).toBeNull()
  })

  it('refuses a collision and names the holder', () => {
    expect(checkSlugChange(holders, 'drawing', 'c9')).toEqual({
      ok: false,
      code: 'slug_taken',
      holderCourseId: 'c1',
      holderTitle: 'Drawing',
    })
    expect(checkSlugChange(holders, 'drawing', 'c1')).toEqual({ ok: true, slug: 'drawing' })
    expect(checkSlugChange(holders, 'fresh', 'c9')).toEqual({ ok: true, slug: 'fresh' })
  })

  it('updates a retired course on an import rather than creating a second one', () => {
    expect(importTarget(holders, 'old-drawing')).toEqual({ action: 'update', courseId: 'c2' })
    expect(importTarget(holders, 'new-course')).toEqual({ action: 'create' })
  })
})
