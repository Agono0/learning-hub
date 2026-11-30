/**
 * Who is asking (PRM-080 boundary). This build has no account flow and no session, so the server
 * cannot verify a caller, and an actor, role or alias string sent by the client is not authority.
 * Privileged course and moderation operations therefore fail closed: they refuse with the same
 * answer instead of acting on a claim the server cannot check. When identity lands, this is the one
 * place that changes.
 */
export function callerVerified(): boolean {
  return false
}

/** The one refusal every privileged action returns until identity exists. */
export function authorityRefusal(what = 'This change'): Response {
  return Response.json(
    {
      ok: false,
      error: 'authority_unavailable',
      detail: {
        code: 'authority_unavailable',
        line: `${what} needs a signed-in owner. This build has no accounts yet.`,
      },
    },
    { status: 403 },
  )
}
