/**
 * Shared helpers for the forms handlers: id params from the registry path,
 * the 404 response every unknown id gets, and FormError → 400 mapping so a
 * core rule refusal reaches the client as a field-level error, never a 500.
 */
import { FormError } from '@learning-hub/core/forms'

export function formParams(req: Request): { id: string } {
  const url = new URL(req.url)
  const segments = url.pathname.split('/').filter(Boolean)
  // /api/forms/:id/... — the id is always the segment after "forms".
  const id = segments[segments.indexOf('forms') + 1]
  return { id: decodeURIComponent(id ?? '') }
}

/** Path helper for the public /api/f/:publicId routes. */
export function publicIdParam(req: Request): string {
  const url = new URL(req.url)
  const segments = url.pathname.split('/').filter(Boolean)
  return decodeURIComponent(segments[segments.indexOf('f') + 1] ?? '')
}

/** Path helper for /api/forms/submission/:token and /api/forms/draft/:token. */
export function tokenParam(req: Request): string {
  const url = new URL(req.url)
  const segments = url.pathname.split('/').filter(Boolean)
  return decodeURIComponent(segments[segments.length - 1] ?? '')
}

export function notFound(): Response {
  // Unpublished and deleted forms return the same not-found (FRS-001 rule
  // 9), so a probe cannot confirm that a form or a workspace exists.
  return Response.json({ error: 'Not found' }, { status: 404 })
}

export function guardFormError(run: () => Response): Response {
  try {
    return run()
  } catch (error) {
    if (error instanceof FormError)
      return Response.json({ error: error.message, code: error.code }, { status: 400 })
    throw error
  }
}

/** The path segment right after a literal one, e.g. the id after "versions". */
export function segmentAfter(req: Request, literal: string): string {
  const segments = new URL(req.url).pathname.split('/').filter(Boolean)
  return decodeURIComponent(segments[segments.lastIndexOf(literal) + 1] ?? '')
}
