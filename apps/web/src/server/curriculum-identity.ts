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
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'
import type { CapabilityId } from '@learning-hub/core/workspace/capabilities'
import type { Principal } from '@learning-hub/core/auth/index'
import type { z } from 'zod'
import { ApiError, readJson } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { INVALID_JSON_MESSAGE } from '@learning-hub/core/platform-server/http'

/** The teacher capability, named from the catalog so it cannot drift from the roles screen. */
export const COURSE_STAFF_CAPABILITY = ROUTE_CAPABILITIES.coursesStaff

const ACTOR_FIELDS = [
  'actorId',
  'by',
  'grantedBy',
  'reviewerId',
  'releasedBy',
  'markerId',
  'adjudicatorId',
  'reopenedBy',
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

/**
 * The verified actor behind a request (401 when there is no session or token).
 *
 * `capability` is what the handler needs to DO, and it is asked of the principal, not of the role:
 * an API key's capabilities are its scopes translated (`SCOPE_CAPABILITIES`), so a key minted for
 * one surface is refused here on every other. Without it the call only settles identity, and a key
 * of any scope reached every learner path in the curriculum.
 */
export async function courseActor(req: Request, capability: CapabilityId): Promise<CourseActor> {
  // `allowMember` is what makes a member session reachable at all: without it `requirePrincipal`
  // refuses every non-owner session with 403 `not_owner` before any capability is read, so a custom
  // role holding `study.state` could not hand work in and a learner could not read their own
  // assignments (#5163, ruled 2026-12-07). The capability asked for on the line below is the bound:
  // a member without it is refused here, and the enrolment and roster checks inside the repos
  // decide what a member with it may do. This does not widen the owner path - an owner session
  // holds `*` either way.
  const principal = await requirePrincipal(req, { capability, allowMember: true })
  return { principal, actorId: principal.actorId, role: roleFor(principal) }
}

/**
 * Options for a body whose fields are not all about the caller.
 *
 * `rewriteRole` defaults to true: a body `role` is the caller's role on a course, and the verified
 * value replaces whatever the client sent, so a client cannot claim one. A route whose body `role`
 * belongs to a TARGET - the teacher being added to a roster (#7744) - turns it off, because there
 * the field is not the caller's to be rewritten.
 */
export interface BindActorOptions {
  rewriteRole?: boolean
}

/** Verifies the actor fields a body carries and writes the verified value back. */
export async function bindCourseActor<B extends object>(
  req: Request,
  body: B,
  capability: CapabilityId,
  options?: BindActorOptions,
): Promise<CourseActor> {
  const actor = await courseActor(req, capability)
  const rec = body as Record<string, unknown>
  for (const key of ACTOR_FIELDS) {
    if (!(key in rec) || rec[key] === undefined) continue
    if (rec[key] !== actor.actorId) {
      throw new ApiError(403, 'not your account', undefined, 'actor_mismatch')
    }
    rec[key] = actor.actorId
  }
  if (options?.rewriteRole !== false && 'role' in rec && rec.role !== undefined) {
    rec.role = actor.role
  }
  return actor
}

/**
 * Reads a JSON body for a course route as the verified caller. A field that names the acting person
 * (actorId, by, markerId and the rest) may be left out: the verified account fills it. When a client
 * does send one it must be the caller's own, or the route answers 403. The body is then validated
 * against the schema, so a page never has to know the account id it acts as.
 */
export async function readCourseJson<T>(
  req: Request,
  schema: z.ZodType<T>,
  capability: CapabilityId,
  options?: BindActorOptions,
): Promise<T> {
  const actor = await courseActor(req, capability)
  const text = await req.clone().text()
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new ApiError(400, INVALID_JSON_MESSAGE)
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const rec = raw as Record<string, unknown>
    for (const key of ACTOR_FIELDS) {
      if (rec[key] !== undefined && rec[key] !== actor.actorId) {
        throw new ApiError(403, 'not your account', undefined, 'actor_mismatch')
      }
      rec[key] = actor.actorId
    }
    req = new Request(req.url, {
      method: req.method,
      headers: req.headers,
      body: JSON.stringify(rec),
    })
  }
  const body = await readJson(req, schema)
  if (body && typeof body === 'object') {
    await bindCourseActor(req, body as object, capability, options)
  }
  return body
}
