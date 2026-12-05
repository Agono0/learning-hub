/**
 * A course shared by link, and enrolling from it (spec 20 LMS-147). Pure rules, no I/O.
 *
 * The point of this file is that a shared link is not a second kind of enrolment. Enrolling from a link
 * produces the same enrolment the catalogue produces - the same fields, no source column that changes
 * what the rules do - and only the event carries where the learner came from. Enrolling does not
 * subscribe anyone to the channel's future updates; the result says so, and the screen repeats it.
 */
export const SHARE_CONTENT_TYPE = 'course' as const
export type ShareVisibility = 'link' | 'invite'

export interface SharedCourseLink {
  token: string
  courseId: number
  /** Who made the link; only that person may withdraw it. Never part of what a visitor is shown. */
  sharedBy: string
  contentType: typeof SHARE_CONTENT_TYPE
  visibility: ShareVisibility
  createdAt: string
  /** Set when the share was withdrawn; a withdrawn share returns not-found. */
  withdrawnAt: string | null
}

export type SharedLinkError =
  { code: 'not_found' } | { code: 'invite_required' } | { code: 'account_required' }

/** What a visitor may do with a shared link, before anything is read. */
export interface SharedLinkAccess {
  canReadPreview: boolean
  canEnrol: boolean
  /** True when reading requires an accepted invite that the visitor does not have. */
  needsInvite: boolean
  needsAccount: boolean
}

export function sharedLinkAccess(
  link: SharedCourseLink,
  visitor: { hasAccount: boolean; inviteAccepted: boolean },
): SharedLinkAccess {
  if (link.withdrawnAt) {
    return { canReadPreview: false, canEnrol: false, needsInvite: false, needsAccount: false }
  }
  if (link.visibility === 'invite' && !visitor.inviteAccepted) {
    return {
      canReadPreview: false,
      canEnrol: false,
      needsInvite: true,
      needsAccount: !visitor.hasAccount,
    }
  }
  return {
    canReadPreview: true,
    canEnrol: visitor.hasAccount,
    needsInvite: false,
    needsAccount: !visitor.hasAccount,
  }
}

/** Reads a shared link's access, refusing a withdrawn share as not-found rather than as an error page. */
export function readSharedLink(
  link: SharedCourseLink | null,
  visitor: { hasAccount: boolean; inviteAccepted: boolean },
): { ok: true; access: SharedLinkAccess } | { ok: false; error: SharedLinkError } {
  if (!link || link.withdrawnAt) return { ok: false, error: { code: 'not_found' } }
  if (link.contentType !== SHARE_CONTENT_TYPE) return { ok: false, error: { code: 'not_found' } }
  const access = sharedLinkAccess(link, visitor)
  if (access.needsInvite) return { ok: false, error: { code: 'invite_required' } }
  return { ok: true, access }
}

/** The enrolment a learner gets from the catalogue. A shared link produces this exact shape. */
export interface EnrolmentRequest {
  courseId: number
  learnerId: string
}

export type EnrolResult =
  | {
      ok: true
      enrolment: EnrolmentRequest
      subscribedToUpdates: false
      event: { name: 'course.enrolled'; source: 'catalogue' | 'share' }
    }
  | { ok: false; error: SharedLinkError }

/**
 * Enrols from a shared link. The row is the catalogue's row; the only difference is the event's source.
 * Subscribing to the channel is a separate action and never happens here (rule 8).
 */
export function enrolFromSharedLink(input: {
  link: SharedCourseLink | null
  learnerId: string | null
  inviteAccepted: boolean
}): EnrolResult {
  if (!input.link || input.link.withdrawnAt) return { ok: false, error: { code: 'not_found' } }
  if (input.link.visibility === 'invite' && !input.inviteAccepted) {
    return { ok: false, error: { code: 'invite_required' } }
  }
  if (!input.learnerId) return { ok: false, error: { code: 'account_required' } }
  return {
    ok: true,
    enrolment: { courseId: input.link.courseId, learnerId: input.learnerId },
    subscribedToUpdates: false,
    event: { name: 'course.enrolled', source: 'share' },
  }
}

/** The same enrolment, from the catalogue, so the two paths can be compared in one test. */
export function enrolFromCatalogue(input: {
  courseId: number
  learnerId: string | null
}): EnrolResult {
  if (!input.learnerId) return { ok: false, error: { code: 'account_required' } }
  return {
    ok: true,
    enrolment: { courseId: input.courseId, learnerId: input.learnerId },
    subscribedToUpdates: false,
    event: { name: 'course.enrolled', source: 'catalogue' },
  }
}

/**
 * What a learner keeps when a share is withdrawn: everything. The enrolment and the progress are not
 * touched by a share going away, so this is a statement of that rule rather than an action.
 */
export function withdrawalKeepsLearning(): { keepsEnrolment: true; keepsProgress: true } {
  return { keepsEnrolment: true, keepsProgress: true }
}
