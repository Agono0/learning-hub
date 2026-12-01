/**
 * Who is acting on a curriculum route. The actor is the verified principal (`requirePrincipal`),
 * never a field in the request. Fields that name the acting person (actorId, by, grantedBy,
 * reviewerId, releasedBy, markerId, adjudicatorId) are claims: they must equal the principal or
 * the route answers 403, and the verified value replaces them. Fields that name somebody else
 * (userId, learnerId) are targets and stay as sent. A role is derived from the principal's
 * capabilities, so `role` in a request is never read.
 *
 * `@/lib/auth` is owned by the identity lane. `COURSE_STAFF_CAPABILITY` is the one capability this
 * lane needs from it (confirmed by that lane). A full-access owner holds it through the wildcard.
 */
import { hasCapability } from '@learning-hub/core/auth/index'
import type { Principal } from '@learning-hub/core/auth/index'
import { ApiError } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const COURSE_STAFF_CAPABILITY = 'courses.staff'

const ACTOR_FIELDS = [
  'actorId',
  'by',
  'grantedBy',
  'reviewerId',
  'releasedBy',
  'markerId',
  'adjudicatorId',
] as const

export type CourseRole = 'assigned_teacher' | 'publisher' | 'learner' | 'other'

export interface CourseActor {
  principal: Principal
  /** The verified acting account. */
  actorId: string
  /** 'publisher' for course staff, 'learner' otherwise. Derived, never requested. */
  role: CourseRole
}

function roleFor(principal: Principal): CourseRole {
  return hasCapability(principal, COURSE_STAFF_CAPABILITY) ? 'publisher' : 'learner'
}

/** The verified actor behind a request (401 when there is no session or token). */
export async function courseActor(req: Request): Promise<CourseActor> {
  const principal = await requirePrincipal(req)
  return { principal, actorId: principal.actorId, role: roleFor(principal) }
}

/** Verifies the actor fields a body carries and writes the verified value back. */
export async function bindCourseActor<B extends object>(
  req: Request,
  body: B,
): Promise<CourseActor> {
  const actor = await courseActor(req)
  const rec = body as Record<string, unknown>
  for (const key of ACTOR_FIELDS) {
    if (!(key in rec) || rec[key] === undefined) continue
    if (rec[key] !== actor.actorId) {
      throw new ApiError(403, 'not your account', undefined, 'actor_mismatch')
    }
    rec[key] = actor.actorId
  }
  if ('role' in rec && rec.role !== undefined) rec.role = actor.role
  return actor
}
