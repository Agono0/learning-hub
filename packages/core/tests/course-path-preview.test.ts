/** The preview before enrolling, and the shared link that opens it (LMS-141, LMS-147). */
import { describe, expect, it } from 'vitest'
import { buildCoursePreview } from '@learning-hub/core/course-path'
import {
  SHARE_CONTENT_TYPE,
  enrolFromCatalogue,
  enrolFromSharedLink,
  readSharedLink,
  sharedLinkAccess,
  withdrawalKeepsLearning,
  type SharedCourseLink,
} from '@learning-hub/core/course-path'

const input = {
  slug: 'bridge-basics',
  title: 'Bridge basics',
  subtitle: 'Learn the table',
  description: 'A first course.',
  level: 'beginner',
  language: 'en',
  estHours: 4,
  updatedAt: '2026-11-30T09:00:00.000Z',
  units: [
    {
      title: 'Foundations',
      lessons: [
        { title: 'Welcome', body: 'Hello', isPreview: true },
        { title: 'Setup', body: 'Secret body' },
      ],
    },
    { title: 'Practice', lessons: [{ title: 'Opening lead' }] },
  ],
  completionRule: 'Finish every lesson and pass the final exam.',
  certificateIssued: true,
  certificateRule: 'Issued on completion.',
}

describe('the preview', () => {
  it('lists the units and the lesson count per unit', () => {
    const result = buildCoursePreview(input)
    if (!result.ok) throw new Error('expected a preview')
    expect(result.preview.units.map((unit) => [unit.title, unit.lessonCount])).toEqual([
      ['Foundations', 2],
      ['Practice', 1],
    ])
  })

  it('shows a lesson body only where the course marks it as a preview', () => {
    const result = buildCoursePreview(input)
    if (!result.ok) throw new Error('expected a preview')
    const [first, second] = result.preview.units[0]!.lessons
    expect(first?.body).toBe('Hello')
    expect(second?.body).toBeNull()
    expect(second?.title).toBe('Setup')
  })

  it('states the completion rule, or says there is none', () => {
    const stated = buildCoursePreview(input)
    if (!stated.ok) throw new Error('expected a preview')
    expect(stated.preview.completionRuleStated).toBe(true)
    expect(stated.preview.completionRule).toContain('final exam')

    const none = buildCoursePreview({ ...input, completionRule: null })
    if (!none.ok) throw new Error('expected a preview')
    expect(none.preview.completionRuleStated).toBe(false)
    expect(none.preview.completionRule).toBeNull()
  })

  it('states whether a certificate is issued', () => {
    const result = buildCoursePreview(input)
    if (!result.ok) throw new Error('expected a preview')
    expect(result.preview.certificateIssued).toBe(true)
    expect(result.preview.certificateRule).toBe('Issued on completion.')
  })

  it('carries no enrolment count, no learner names and no reviews', () => {
    const result = buildCoursePreview(input)
    if (!result.ok) throw new Error('expected a preview')
    const keys = Object.keys(result.preview)
    expect(keys).not.toContain('enrolments')
    expect(keys).not.toContain('learners')
    expect(keys).not.toContain('reviews')
    expect(keys).not.toContain('rating')
  })

  it('refuses a course whose spec fails validation, and hands the owner the error', () => {
    const result = buildCoursePreview({ ...input, specError: 'unit 2 has no lessons' })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.code).toBe('invalid_spec')
    expect(result.error.detail).toBe('unit 2 has no lessons')
  })
})

describe('a shared link', () => {
  const link = (over: Partial<SharedCourseLink> = {}): SharedCourseLink => ({
    token: 'tok_1',
    courseId: 7,
    sharedBy: 'owner-1',
    contentType: SHARE_CONTENT_TYPE,
    visibility: 'link',
    createdAt: '2026-01-01T00:00:00.000Z',
    withdrawnAt: null,
    ...over,
  })

  it('uses the existing course content type', () => {
    expect(link().contentType).toBe('course')
  })

  it('is readable with no account and needs one to enrol', () => {
    const access = sharedLinkAccess(link(), { hasAccount: false, inviteAccepted: false })
    expect(access.canReadPreview).toBe(true)
    expect(access.canEnrol).toBe(false)
    expect(access.needsAccount).toBe(true)
  })

  it('is not readable before an invite is accepted', () => {
    const result = readSharedLink(link({ visibility: 'invite' }), {
      hasAccount: true,
      inviteAccepted: false,
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error).toEqual({ code: 'invite_required' })
  })

  it('returns not-found once withdrawn', () => {
    const result = readSharedLink(link({ withdrawnAt: '2026-12-01T00:00:00.000Z' }), {
      hasAccount: true,
      inviteAccepted: true,
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error).toEqual({ code: 'not_found' })
  })

  it('enrols in the same course with the same row as the catalogue', () => {
    const fromLink = enrolFromSharedLink({ link: link(), learnerId: 'L1', inviteAccepted: false })
    const fromCatalogue = enrolFromCatalogue({ courseId: 7, learnerId: 'L1' })
    if (!fromLink.ok || !fromCatalogue.ok) throw new Error('expected both to enrol')
    expect(fromLink.enrolment).toEqual(fromCatalogue.enrolment)
    expect(fromLink.event.source).toBe('share')
    expect(fromCatalogue.event.source).toBe('catalogue')
    expect(fromLink.subscribedToUpdates).toBe(false)
  })

  it('refuses to enrol a visitor with no account', () => {
    const result = enrolFromSharedLink({ link: link(), learnerId: null, inviteAccepted: true })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error).toEqual({ code: 'account_required' })
  })

  it('keeps the enrolment and the progress when the share is withdrawn', () => {
    expect(withdrawalKeepsLearning()).toEqual({ keepsEnrolment: true, keepsProgress: true })
    expect(
      enrolFromSharedLink({
        link: link({ withdrawnAt: 'x' }),
        learnerId: 'L1',
        inviteAccepted: true,
      }).ok,
    ).toBe(false)
  })
})
