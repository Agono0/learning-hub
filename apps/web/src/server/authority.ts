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

/**
 * The refusal for a privileged route, or null when the caller may go ahead. A caller with no
 * credential at all is told to sign in (401); a signed-in caller who is not course staff is
 * refused (403). The two are different answers, so the screen can say which happened.
 */
export function callerRefusal(req: Request, what = 'This change'): Response | null {
  const r = resolvePrincipal(req)
  if (!r.ok) {
    return Response.json(
      {
        ok: false,
        error: 'auth_required',
        detail: { code: 'auth_required', line: 'Sign in to continue.' },
      },
      { status: 401 },
    )
  }
  if (hasCapability(r.principal, COURSE_STAFF_CAPABILITY)) return null
  return authorityRefusal(what)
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
