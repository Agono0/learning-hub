/**
 * Shareable course links (spec 20 LMS-147). The rules live in `@learning-hub/core/course-path/shared`:
 * a withdrawn link is not found, an invite-only link needs an accepted invite, and an enrolment from a
 * link is the catalogue's own enrolment row with only the event's source differing. Nothing here
 * subscribes anyone to a channel: that is a separate action and never a side effect of enrolling.
 */
import { eq } from 'drizzle-orm'
import {
  enrolFromSharedLink,
  readSharedLink,
  type EnrolResult,
  type SharedCourseLink,
  type SharedLinkAccess,
  type SharedLinkError,
} from '@learning-hub/core/course-path/shared'
import { getDb, type LearningHubDB } from '../client'
import { courseShareLinks } from '../schema'

function toLink(row: typeof courseShareLinks.$inferSelect): SharedCourseLink {
  return {
    token: row.token,
    courseId: row.courseId,
    sharedBy: row.sharedBy,
    contentType: 'course',
    visibility: row.visibility,
    createdAt: row.createdAt,
    withdrawnAt: row.withdrawnAt,
  }
}

function newToken(): string {
  const bytes = new Uint8Array(12)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('')
}

export function createCourseShareLink(input: {
  courseId: number
  sharedBy: string
  visibility: 'link' | 'invite'
  now?: string
  database?: LearningHubDB
}): SharedCourseLink {
  const db = input.database ?? getDb()
  const token = newToken()
  const createdAt = input.now ?? new Date().toISOString()
  db.insert(courseShareLinks)
    .values({
      token,
      courseId: input.courseId,
      sharedBy: input.sharedBy,
      visibility: input.visibility,
      createdAt,
      withdrawnAt: null,
    })
    .run()
  return {
    token,
    courseId: input.courseId,
    sharedBy: input.sharedBy,
    contentType: 'course',
    visibility: input.visibility,
    createdAt,
    withdrawnAt: null,
  }
}

/** Reads a token. A withdrawn or unknown token is not-found, which is the rule and not an error page. */
export function readShareLink(
  token: string,
  visitor: { hasAccount: boolean; inviteAccepted: boolean },
  database?: LearningHubDB,
):
  | { ok: true; link: SharedCourseLink; access: SharedLinkAccess }
  | { ok: false; error: SharedLinkError } {
  const db = database ?? getDb()
  const row = db.select().from(courseShareLinks).where(eq(courseShareLinks.token, token)).get()
  const read = readSharedLink(row ? toLink(row) : null, visitor)
  if (!read.ok) return { ok: false, error: read.error }
  return { ok: true, link: toLink(row!), access: read.access }
}

/**
 * Enrols the caller through a token. The learner is the caller, never a body field, and the result is
 * the catalogue's enrolment row: the same table, the same shape, with `source: 'share'` on the event.
 */
export function enrolThroughShareLink(input: {
  token: string
  learnerId: string | null
  inviteAccepted: boolean
  database?: LearningHubDB
}): EnrolResult {
  const db = input.database ?? getDb()
  const row = db
    .select()
    .from(courseShareLinks)
    .where(eq(courseShareLinks.token, input.token))
    .get()
  return enrolFromSharedLink({
    link: row ? toLink(row) : null,
    learnerId: input.learnerId,
    inviteAccepted: input.inviteAccepted,
  })
}

/** Withdraws a link. The date is set and the row stays: learners who enrolled keep their enrolment. */
export function withdrawShareLink(
  token: string,
  actor: string,
  now: string = new Date().toISOString(),
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: { code: 'not_found' | 'forbidden' } } {
  const db = database ?? getDb()
  const row = db.select().from(courseShareLinks).where(eq(courseShareLinks.token, token)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  if (row.sharedBy !== actor) return { ok: false, error: { code: 'forbidden' } }
  db.update(courseShareLinks)
    .set({ withdrawnAt: now })
    .where(eq(courseShareLinks.token, token))
    .run()
  return { ok: true }
}
