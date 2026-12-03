/**
 * Robots rules for a published site (spec 14.11 NAV-005). The rule disallows the private surfaces
 * by path, not by meta tag alone, because a crawler may never fetch the page that carries the tag;
 * and the sitemap address lives in the same string, so the two cannot drift.
 */

export interface RobotsOptions {
  /** The origin serving the site right now, so a custom domain changes nothing (rule 7). */
  origin: string
  publicId: string
  /** SIT-006: the owner's whole-site switch. Off means disallow everything (rule 5). */
  indexable: boolean
  /** The search path is excluded whether or not search is on (rule 3). */
  searchPath?: string
}

/** The path segment the site's own API answers on, excluded from crawling. */
export const SITE_PRIVATE_PATHS = ['api'] as const

export function robotsTxt(opts: RobotsOptions): string {
  const base = `/s/${opts.publicId}`
  if (!opts.indexable) {
    return ['User-agent: *', 'Disallow: /', ''].join('\n')
  }
  const disallowed = [`${base}/${SITE_PRIVATE_PATHS[0]}`, `${base}/${opts.searchPath ?? 'search'}`]
  return [
    'User-agent: *',
    'Allow: /',
    ...disallowed.map((path) => `Disallow: ${path}`),
    `Sitemap: ${opts.origin}${base}/sitemap.xml`,
    '',
  ].join('\n')
}
