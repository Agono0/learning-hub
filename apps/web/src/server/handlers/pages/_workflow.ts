/**
 * Helpers for the page workflow handlers (spec 04.35 PGS-460 to PGS-465). Not a route.
 * A refusal answers with a stable `code` so the client picks its own words.
 */
export type IdContext = { params: Promise<{ id: string }> }

export function refusal(code: string, status: number): Response {
  return Response.json({ ok: false, code }, { status })
}
