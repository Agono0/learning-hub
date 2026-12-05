/**
 * The `kind` filter on a site search: `?kind=page`, `?kind=attachment`, or both, repeated or comma
 * separated. An unknown kind is refused rather than ignored, because ignoring it would answer a
 * narrowed question with a wider answer and call it the same thing.
 */
import type { SearchDocKind } from '@learning-hub/core/sites'
import { ApiError } from './api'

/** The kinds a site search can narrow to. A site index holds pages and the files attached to them. */
const SITE_DOC_KINDS: readonly SearchDocKind[] = ['page', 'attachment']

export function siteDocKinds(params: URLSearchParams): SearchDocKind[] | undefined {
  const asked = params
    .getAll('kind')
    .flatMap((value) => value.split(','))
    .map((value) => value.trim().toLowerCase())
    .filter((value) => value.length > 0)
  if (asked.length === 0) return undefined
  const unknown = asked.find((value) => !SITE_DOC_KINDS.includes(value as SearchDocKind))
  if (unknown !== undefined) throw new ApiError(400, `Unknown kind: ${unknown}`)
  return SITE_DOC_KINDS.filter((kind) => asked.includes(kind))
}
