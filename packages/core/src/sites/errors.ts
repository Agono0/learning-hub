/**
 * Site errors (spec 14.4). One class with a stable `code`, the same shape the other L7 domains
 * use, so `l7Guard` maps it to an HTTP status without matching English text.
 */
export type SiteErrorCode =
  | 'not_found'
  | 'invalid'
  | 'limit'
  | 'page_missing'
  | 'cycle'
  | 'not_published'
  | 'already_published'
  | 'not_editor'
  | 'conflict'
  | 'nav_cycle'
  | 'nav_depth'
  | 'redirect_loop'
  | 'query_short'
  | 'confirm_required'

export class SiteError extends Error {
  constructor(
    public readonly code: SiteErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'SiteError'
  }
}
