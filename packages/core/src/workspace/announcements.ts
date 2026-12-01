/**
 * An announcement to all members (ANC-001 to ANC-003, spec 15.43).
 *
 * The owner saying one thing to everyone in the workspace at once: a banner, an
 * email, and a record. This is the workspace owner's voice, not the platform's.
 *
 * The rules this module holds:
 *
 * - A title and a plain-text body with a stated cap, written in the workspace's
 *   language by the owner (rule 1): translation is the owner's job in their own
 *   workspace.
 * - One live announcement at a time: publishing a new one replaces the banner and
 *   the previous one stays in the record (rule 2), because stacked banners are how
 *   nobody reads anything.
 * - The banner dismisses per member, and dismissal never deletes the record
 *   (rule 3).
 * - The banner carries the author's name and the date (rule 4): an unsigned banner
 *   reads as the platform talking, and it is not.
 * - An announcement can carry an expiry date after which the banner stops showing
 *   (rule 5).
 */

export const ANNOUNCEMENT_TITLE_MAX = 120
export const ANNOUNCEMENT_BODY_MAX = 2000

export interface Announcement {
  id: string
  title: string
  body: string
  authorName: string
  publishedOn: string
  expiresOn: string | null
}

export type PublishDecision =
  | {
      ok: true
      announcement: Announcement
      /** Rule 2. */
      replacesLiveBanner: string | null
      /** Rule 4. */
      signedWithAuthorAndDate: true
      audit: { action: 'workspace.announcement.published'; actorId: string; announcementId: string }
    }
  | { ok: false; reason: string }

/** Publish an announcement. Owner only; the banner shows the newest (rules 1 and 2). */
export function publishAnnouncement(input: {
  actorIsOwner: boolean
  actorId: string
  authorName: string
  id: string
  title: string
  body: string
  publishedOn: string
  expiresOn: string | null
  liveAnnouncementId: string | null
}): PublishDecision {
  if (!input.actorIsOwner)
    return { ok: false, reason: 'only the owner writes to the whole workspace' }
  const title = input.title.trim()
  const body = input.body.trim()
  if (title === '') return { ok: false, reason: 'an announcement needs a title' }
  if (title.length > ANNOUNCEMENT_TITLE_MAX) {
    return { ok: false, reason: `the title is at most ${ANNOUNCEMENT_TITLE_MAX} characters` }
  }
  if (body === '') return { ok: false, reason: 'an announcement needs a body' }
  if (body.length > ANNOUNCEMENT_BODY_MAX) {
    return { ok: false, reason: `the body is at most ${ANNOUNCEMENT_BODY_MAX} characters` }
  }
  if (input.expiresOn !== null && input.expiresOn <= input.publishedOn) {
    return { ok: false, reason: 'an expiry date must be after the day it is published' }
  }
  if (input.authorName.trim() === '') {
    return { ok: false, reason: 'an announcement is signed with the author’s name' }
  }
  return {
    ok: true,
    announcement: {
      id: input.id,
      title,
      body,
      authorName: input.authorName.trim(),
      publishedOn: input.publishedOn,
      expiresOn: input.expiresOn,
    },
    replacesLiveBanner: input.liveAnnouncementId,
    signedWithAuthorAndDate: true,
    audit: {
      action: 'workspace.announcement.published',
      actorId: input.actorId,
      announcementId: input.id,
    },
  }
}

/** Rule 3 and 5: what a member sees, and what dismissal does. */
export function bannerState(input: {
  announcement: Announcement | null
  dismissedByMember: boolean
  today: string
}): { show: boolean; reason: string; stillInNoticeList: true } {
  if (input.announcement === null)
    return { show: false, reason: 'no announcement is live', stillInNoticeList: true }
  if (input.announcement.expiresOn !== null && input.today > input.announcement.expiresOn) {
    return {
      show: false,
      reason: `this announcement expired on ${input.announcement.expiresOn}`,
      stillInNoticeList: true,
    }
  }
  if (input.dismissedByMember) {
    return {
      show: false,
      reason: 'this member dismissed it; it stays in the notice list',
      stillInNoticeList: true,
    }
  }
  return { show: true, reason: 'live and not dismissed', stillInNoticeList: true }
}

/** ANC-003: what the record holds, and the limits it states. */
export function announcementRecord(input: { announcements: readonly Announcement[] }): {
  entries: Array<{
    id: string
    title: string
    authorName: string
    publishedOn: string
    expired: boolean
  }>
  dismissalDeletesNothing: true
} {
  return {
    entries: input.announcements.map((a) => ({
      id: a.id,
      title: a.title,
      authorName: a.authorName,
      publishedOn: a.publishedOn,
      expired: a.expiresOn !== null,
    })),
    dismissalDeletesNothing: true,
  }
}
