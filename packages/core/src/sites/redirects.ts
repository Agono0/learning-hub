/**
 * Slug-change redirects (spec 14.11 NAV-003). A published rename leaves a redirect so a link
 * someone shared still lands on the page, and a chain of renames collapses to one hop because a
 * second rename retargets the existing row instead of adding another.
 */
import { SiteError } from './errors'

export interface SiteRedirect {
  fromPath: string
  toPath: string
  createdAt: number
  reason: string
}

/** Paths are stored site-relative (rule 8): no origin, no leading or trailing slash. */
export function normalizeSitePath(path: string): string {
  return path.replace(/^\/+/, '').replace(/\/+$/, '')
}

/** One hop only: the target of a redirect is never itself a redirect source (rule 2). */
export function resolveRedirect(redirects: readonly SiteRedirect[], path: string): string | null {
  const key = normalizeSitePath(path)
  return redirects.find((r) => r.fromPath === key)?.toPath ?? null
}

/**
 * The redirect list after a rename. `fromPath` is the slug the page had, `toPath` the slug it has
 * now. A redirect that already pointed at `fromPath` is retargeted so the chain stays one hop
 * (rule 2), and a move that would close a loop is refused naming both paths (rule 5).
 */
export function planRename(
  redirects: readonly SiteRedirect[],
  input: { fromPath: string; toPath: string; now: number; reason?: string },
): SiteRedirect[] {
  const from = normalizeSitePath(input.fromPath)
  const to = normalizeSitePath(input.toPath)
  if (from.length === 0 || to.length === 0) {
    throw new SiteError('invalid', 'a redirect needs both an old and a new path')
  }
  if (from === to) return [...redirects]

  // Rule 5: follow the new path's own redirects; if they lead back to `from`, the pair is a loop.
  const seen = new Set<string>([to])
  let cursor = resolveRedirect(redirects, to)
  while (cursor) {
    if (cursor === from) {
      throw new SiteError(
        'redirect_loop',
        `redirect from ${from} to ${to} would loop: ${to} already leads back to ${from}`,
      )
    }
    if (seen.has(cursor)) break
    seen.add(cursor)
    cursor = resolveRedirect(redirects, cursor)
  }

  // Rule 2: retarget whatever already pointed here, so the chain stays one hop. A row that
  // already carries this source is updated in place; a row that pointed at it is retargeted; and
  // only a path with no row at all gets a new one.
  const hadSource = redirects.some((r) => r.fromPath === from)
  // Rule 9: a page renamed twice ends with one redirect holding the final target, so a rename
  // that folded into an existing row adds no second one.
  const folded = redirects.some((r) => r.toPath === from)
  const next: SiteRedirect[] = redirects.map((r) => {
    if (r.fromPath === from) return { ...r, toPath: to }
    if (r.toPath === from) return { ...r, toPath: to }
    return r
  })
  if (hadSource || folded) return next
  return [
    ...next,
    { fromPath: from, toPath: to, createdAt: input.now, reason: input.reason ?? 'rename' },
  ]
}
