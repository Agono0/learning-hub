/**
 * Who is asking (PRM-080 boundary). A privileged course or moderation operation runs only for a
 * verified principal that holds the course-staff capability; an actor, role or alias string sent
 * by the client is not authority. Everyone else gets the one refusal below, and nothing changes.
 * The principal comes from the identity lane (`@/lib/auth`): session cookie or bearer key.
 */
import { hasCapability } from '@learning-hub/core/auth/index'
import { resolvePrincipal } from '@/lib/auth'
import { COURSE_STAFF_CAPABILITY } from '@/server/curriculum-identity'

export function callerVerified(req: Request): boolean {
  const r = resolvePrincipal(req)
  return r.ok && hasCapability(r.principal, COURSE_STAFF_CAPABILITY)
}

/** The one refusal every privileged action returns for an unverified caller. */
export function authorityRefusal(what = 'This change'): Response {
  return Response.json(
    {
      ok: false,
      error: 'authority_unavailable',
      detail: {
        code: 'authority_unavailable',
        line: `${what} needs a signed-in owner. Sign in as the owner first.`,
      },
    },
    { status: 403 },
  )
}
