/**
 * What a published site tells search engines and link previews (spec 14.4 SIT-006).
 *
 * Defaults are the product decision, not a toggle somebody forgot: no index, no referrer, and a
 * preview card built only from what the owner wrote. One source feeds the meta tags, the Open
 * Graph tags and the Twitter card, so the two previews cannot disagree.
 */
import { SITE_LIMITS } from './model'

export interface SiteMetaInput {
  title: string
  /** Owner-written description. Empty means "use the page's first paragraph". */
  description: string
  firstParagraph?: string
  indexable: boolean
  canonicalUrl: string
  imageUrl?: string | null
}

export interface SiteMeta {
  robots: string
  referrer: string
  canonical: string
  /** `property`/`content` pairs, in emit order. Open Graph and Twitter read the same values. */
  tags: { property: string; content: string }[]
  descriptionTruncated: boolean
}

/** Cap the preview description and mark the cut with an ellipsis (rule 5). */
export function previewDescription(
  description: string,
  firstParagraph = '',
  max = SITE_LIMITS.previewDescriptionChars,
): { text: string; truncated: boolean } {
  const source = (description.trim() || firstParagraph.trim()).replace(/\s+/g, ' ')
  if (source.length <= max) return { text: source, truncated: false }
  // Cut on a word boundary when there is one close enough, so the card does not end mid-word.
  const slice = source.slice(0, max - 1)
  const space = slice.lastIndexOf(' ')
  const body = space > max * 0.6 ? slice.slice(0, space) : slice
  return { text: `${body.trimEnd()}…`, truncated: true }
}

/**
 * The head a published page emits. `noindex, nofollow` and `no-referrer` are the defaults; the
 * owner turning indexing on changes only the robots line and the sitemap.
 */
export function siteMeta(input: SiteMetaInput): SiteMeta {
  const description = previewDescription(input.description, input.firstParagraph ?? '')
  const tags: { property: string; content: string }[] = [
    { property: 'og:type', content: 'website' },
    { property: 'og:title', content: input.title },
    { property: 'og:url', content: input.canonicalUrl },
  ]
  if (description.text.length > 0)
    tags.push({ property: 'og:description', content: description.text })
  if (input.imageUrl) tags.push({ property: 'og:image', content: input.imageUrl })
  tags.push({
    property: 'twitter:card',
    content: input.imageUrl ? 'summary_large_image' : 'summary',
  })
  tags.push({ property: 'twitter:title', content: input.title })
  if (description.text.length > 0)
    tags.push({ property: 'twitter:description', content: description.text })
  if (input.imageUrl) tags.push({ property: 'twitter:image', content: input.imageUrl })
  return {
    robots: input.indexable ? 'index, follow' : 'noindex, nofollow',
    referrer: 'no-referrer',
    canonical: input.canonicalUrl,
    tags,
    descriptionTruncated: description.truncated,
  }
}

/**
 * A sitemap exists only when indexing is on (rule 3), and it lists published pages only. The
 * lastmod is the site's own publish time; a page has no per-page timestamp on purpose, so the
 * sitemap never claims a freshness the site cannot prove.
 */
export function sitemapXml(entries: readonly { loc: string; lastmod: string }[]): string | null {
  if (entries.length === 0) return null
  const urls = entries
    .map(
      (e) =>
        `  <url><loc>${escapeXml(e.loc)}</loc><lastmod>${escapeXml(e.lastmod)}</lastmod></url>`,
    )
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** The sentence the indexing toggle must show, in both directions (rules 2 and 10). */
export function indexingWarningKeys(indexable: boolean): string[] {
  return indexable ? ['l7.sites.index.on.warn'] : ['l7.sites.index.off.note']
}

/**
 * The content security policy a published page answers with (SIT-004 rule 6).
 *
 * Script comes from the site's own origin only, so a block cannot pull in someone else's code and
 * a third party script never runs because the owner pasted it. An embed the owner opted into is
 * the one exception, and it has to name its origins: nothing is allowed by wildcard. Styles allow
 * inline because the site renders the owner's theme tokens as inline custom properties, and frames
 * stay off unless an embed needs them.
 */
export function siteCsp(embedOrigins: readonly string[] = []): string {
  const origins = embedOrigins
    .map((origin) => origin.trim())
    .filter((origin) => /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(origin))
  const script = ["'self'", ...origins].join(' ')
  const frame = origins.length > 0 ? origins.join(' ') : "'none'"
  return [
    "default-src 'self'",
    `script-src ${script}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "media-src 'self'",
    "font-src 'self'",
    `frame-src ${frame}`,
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join('; ')
}
