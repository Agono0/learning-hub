/**
 * Shared helpers for the site handlers: id params from the registry path, the one not-found body,
 * and SiteError → HTTP mapping so a core refusal reaches the client with its stable code.
 */
import { SiteError } from '@learning-hub/core/sites'
import { ApiError } from '@/lib/api'

/** `/api/sites/:id/...` — the id is the segment after "sites". */
export function siteIdParam(req: Request): string {
  const segments = new URL(req.url).pathname.split('/').filter(Boolean)
  return decodeURIComponent(segments[segments.indexOf('sites') + 1] ?? '')
}

/** `/api/sites/:id/pages/:pageId/...` — the page id follows "pages". */
export function sitePageParams(req: Request): { id: string; pageId: string } {
  const segments = new URL(req.url).pathname.split('/').filter(Boolean)
  return {
    id: decodeURIComponent(segments[segments.indexOf('sites') + 1] ?? ''),
    pageId: decodeURIComponent(segments[segments.indexOf('pages') + 1] ?? ''),
  }
}

/** `/api/s/:publicId` — one segment after "s". */
export function publicSiteIdParam(req: Request): string {
  const segments = new URL(req.url).pathname.split('/').filter(Boolean)
  try {
    return decodeURIComponent(segments[segments.indexOf('s') + 1] ?? '')
  } catch {
    return segments[segments.indexOf('s') + 1] ?? ''
  }
}

/** A site that never existed and a site that is unpublished answer identically (SIT-005 rule 1). */
export function notFound(): Response {
  return Response.json({ error: 'Not found' }, { status: 404 })
}

const STATUS: Record<string, number> = {
  not_found: 404,
  page_missing: 404,
  not_published: 409,
  already_published: 409,
  conflict: 409,
  nav_cycle: 409,
  nav_depth: 409,
  redirect_loop: 409,
  query_short: 400,
  limit: 409,
  not_editor: 403,
  confirm_required: 409,
}

export function guardSiteError<T>(run: () => T): T {
  try {
    return run()
  } catch (error) {
    if (error instanceof SiteError)
      throw new ApiError(STATUS[error.code] ?? 422, error.message, { code: error.code })
    throw error
  }
}

/**
 * A site in another workspace answers 404, not 403: a refusal must not confirm that a site
 * exists somewhere the caller cannot see. A session that is not pinned to a workspace is the
 * owner's own and passes.
 */
export function assertSiteWorkspace(
  principal: { workspaceId: string | null },
  workspaceId: string,
): void {
  if (principal.workspaceId !== null && principal.workspaceId !== workspaceId)
    throw new ApiError(404, 'Not found')
}
