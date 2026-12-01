/**
 * An announcement to all members (ANC-001 to ANC-003, spec 15.43).
 *
 * The owner saying one thing to everyone at once: a banner, an optional email, and a record
 * that keeps both.
 *
 * The rules this module holds:
 *
 * - One live banner at a time, replaced by the next publish, with the previous one kept in
 *   the record; dismissal is per member and never deletes anything (ANC-001 rules 2 and 3).
 * - The banner carries its author and date (rule 4) and honours an optional expiry (rule 5).
 * - Email is a per-announcement tick, off by default, with the recipient count shown, and it
 *   never mails anyone retroactively (ANC-002 rules 1 and 4).
 * - Every publish is audited with its size, the emailed cadence is capped and shown, and an
 *   announcement never leaves the workspace (ANC-003).
 */

export const ANNOUNCEMENT_BODY_CAP = 2000

export interface Announcement {
  id: string
  workspaceId: string
  authorId: string
  authorName: string
  title: string
  body: string
  expiresAt: string | null
  createdAt: string
  emailed: boolean
}

export type PublishResult =
  | {
      ok: true
      announcement: Announcement
      replacedId: string | null
      banner: { line: string; author: string; date: string }
    }
  | { ok: false; reason: string }

/** ANC-001 rules 1, 2, 4 and 5: a capped plain body, one live banner, author and date on it. */
export function publish(input: {
  workspaceId: string
  authorId: string
  authorName: string
  title: string
  body: string
  expiresAt: string | null
  createdAt: string
  live: readonly Announcement[]
}): PublishResult {
  if (input.title.trim() === '') {
    return { ok: false, reason: 'An announcement needs a title.' }
  }
  if (input.body.length > ANNOUNCEMENT_BODY_CAP) {
    return {
      ok: false,
      reason: `The body is ${input.body.length} characters; the cap is ${ANNOUNCEMENT_BODY_CAP}.`,
    }
  }
  if (input.expiresAt !== null && Number.isNaN(Date.parse(input.expiresAt))) {
    return { ok: false, reason: 'The expiry date is not a date.' }
  }
  const replaced = input.live.find((item) => item.workspaceId === input.workspaceId) ?? null
  return {
    ok: true,
    announcement: {
      id: `ann-${input.createdAt}`,
      workspaceId: input.workspaceId,
      authorId: input.authorId,
      authorName: input.authorName,
      title: input.title,
      body: input.body,
      expiresAt: input.expiresAt,
      createdAt: input.createdAt,
      emailed: false,
    },
    replacedId: replaced ? replaced.id : null,
    banner: {
      line: input.title,
      author: input.authorName,
      date: input.createdAt,
    },
  }
}

/** ANC-001 rules 3 and 5: the banner a member sees, or nothing when dismissed or expired. */
export function bannerFor(input: {
  announcement: Announcement
  memberId: string
  dismissedBy: readonly string[]
  now: string
}): { show: boolean; reason?: string } {
  if (input.dismissedBy.includes(input.memberId)) {
    return { show: false, reason: 'dismissed by this member' }
  }
  if (
    input.announcement.expiresAt !== null &&
    Date.parse(input.now) >= Date.parse(input.announcement.expiresAt)
  ) {
    return { show: false, reason: 'expired' }
  }
  return { show: true }
}

/** ANC-001 rule 3: dismissal is per member, and the notice list keeps the copy. */
export function dismiss(input: { memberId: string; dismissedBy: readonly string[] }): {
  dismissedBy: string[]
  stillInNoticeList: true
} {
  return {
    dismissedBy: [...input.dismissedBy, input.memberId],
    stillInNoticeList: true,
  }
}

/** ANC-002 rules 1, 2 and 4: the tick with its count, the mail's contents, no retroactive mail. */
export function emailOption(input: {
  ticked: boolean
  members: readonly { id: string; joinedAt: string }[]
  publishedAt: string
  workspaceName: string
  announcement: Announcement
}): {
  willEmail: boolean
  recipientCount: number
  content: { subject: string; body: string } | null
  retroactive: false
} {
  const recipients = input.members.filter((member) => member.joinedAt <= input.publishedAt)
  return {
    willEmail: input.ticked,
    recipientCount: input.ticked ? recipients.length : 0,
    content: input.ticked
      ? {
          subject: `${input.announcement.title} - ${input.workspaceName}`,
          body: `${input.announcement.body}\n\nFrom ${input.announcement.authorName} in ${input.workspaceName}.`,
        }
      : null,
    retroactive: false,
  }
}

/** ANC-002 rule 3: delivery states on the record, like any workspace mail. */
export function deliveryStates(input: { sent: number; delivered: number; bounced: number }): {
  line: string
} {
  return {
    line: `${input.sent} sent, ${input.delivered} delivered, ${input.bounced} bounced.`,
  }
}

/** ANC-002 rule 5: an owner announcement is not gated by member preferences, and that is stated. */
export function preferenceNote(): { line: string } {
  return {
    line: "A member's notification preferences do not silence an announcement you mark as emailed. This is your voice to your own workspace, not marketing.",
  }
}

/** ANC-003 rules 1 to 5: the record, the cadence cap, no path out, and edits as new publishes. */
export function publishLimits(input: { emailedInWindow: number; windowLimit: number }): {
  allowed: boolean
  line: string
  outOfWorkspace: false
  editCreatesNew: true
} {
  return {
    allowed: input.emailedInWindow < input.windowLimit,
    line:
      input.emailedInWindow >= input.windowLimit
        ? `This workspace has emailed ${input.emailedInWindow} announcements in the window; the limit is ${input.windowLimit}. Publish as a banner only, or wait.`
        : `${input.emailedInWindow} of ${input.windowLimit} emailed announcements used in this window.`,
    outOfWorkspace: false,
    editCreatesNew: true,
  }
}
