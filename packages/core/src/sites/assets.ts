/**
 * Assets on a published site (spec 14.4 SIT-004).
 *
 * A site serves its own files from its own address: the path carries a content hash, so the
 * cache header can allow a year, and two sites using the same file store the bytes once
 * (rule 1 and rule 9). Nothing third party loads by default: an external image or embed in a
 * page's markdown is replaced by its alt text unless the owner opted that domain in, and the
 * publish sheet lists the domains the page would contact (rule 5 and rule 7). An uploaded font
 * is served only with the licence line the owner filled (rule 3).
 */
import { SiteError } from './errors'

export const SITE_ASSET_LIMITS = {
  /** Refused at upload with the file named, never silently downscaled (rule 2, `proposal`). */
  imageBytes: 8 * 1024 * 1024,
  fontBytes: 5 * 1024 * 1024,
  mediaBytes: 50 * 1024 * 1024,
  filenameChars: 120,
  licenceChars: 300,
  pathChars: 200,
} as const

export type SiteAssetKind = 'image' | 'font' | 'media'

const FONT_MIMES = new Set(['font/woff', 'font/woff2', 'font/ttf', 'font/otf'])
const FONT_EXTS = new Set(['woff', 'woff2', 'ttf', 'otf'])

/** The kind an uploaded file publishes as, from its mime type and extension. */
export function siteAssetKind(mime: string, filename: string): SiteAssetKind | null {
  const ext = (filename.split('.').pop() ?? '').toLowerCase()
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('video/') || mime.startsWith('audio/')) return 'media'
  if (FONT_MIMES.has(mime) || FONT_EXTS.has(ext)) return 'font'
  return null
}

const SIZE_CAP: Record<SiteAssetKind, number> = {
  image: SITE_ASSET_LIMITS.imageBytes,
  font: SITE_ASSET_LIMITS.fontBytes,
  media: SITE_ASSET_LIMITS.mediaBytes,
}

/**
 * Validate one upload before it is stored. Refusals name the file (rule 2): a type a site does
 * not serve, a file over its kind's cap, and a font without its licence line (rule 3).
 */
export function assertPublishableAsset(input: {
  filename: string
  mime: string
  bytes: number
  licence?: string | null
}): SiteAssetKind {
  const filename = input.filename.trim()
  if (filename.length === 0 || filename.length > SITE_ASSET_LIMITS.filenameChars)
    throw new SiteError('invalid', 'An asset needs a file name')
  const kind = siteAssetKind(input.mime, filename)
  if (kind === null)
    throw new SiteError('invalid', `"${filename}" is not an image, a font or a media file`)
  if (input.bytes > SIZE_CAP[kind])
    throw new SiteError(
      'limit',
      `"${filename}" is over the ${Math.floor(SIZE_CAP[kind] / (1024 * 1024))} MB limit for a published ${kind}`,
    )
  if (kind === 'font') {
    const licence = input.licence?.trim() ?? ''
    if (licence.length === 0)
      throw new SiteError('invalid', `"${filename}" is a font: state its licence to publish it`)
    if (licence.length > SITE_ASSET_LIMITS.licenceChars)
      throw new SiteError('invalid', 'A font licence line is at most 300 characters')
  }
  return kind
}

/**
 * The public path of one asset: the content hash plus a readable name, so the same bytes always
 * answer at the same address and a changed file gets a new one (rule 1).
 */
export function siteAssetPath(hash: string, filename: string): string {
  const base = filename
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SITE_ASSET_LIMITS.filenameChars)
  const path = `${hash.slice(0, 16)}-${base || 'asset'}`
  return path.slice(0, SITE_ASSET_LIMITS.pathChars)
}

/** Year-long immutable caching is safe exactly because the path carries the hash (rule 1). */
export function siteAssetCacheControl(): string {
  return 'public, max-age=31536000, immutable'
}

/** One third-party request a page's markdown would make: an externally hosted image. */
export interface ThirdPartyRequest {
  url: string
  domain: string
  alt: string
}

const IMAGE_MD = /!\[([^\]]*)\]\(([^)\s]+)\)/g

/**
 * Every external image a page would load, with its domain, for the publish sheet's "third party
 * domains" line (rule 5). Links a reader must click load nothing, so only images are listed.
 */
export function thirdPartyRequests(markdown: string): ThirdPartyRequest[] {
  const out: ThirdPartyRequest[] = []
  for (const match of markdown.matchAll(IMAGE_MD)) {
    const url = match[2]!
    if (!/^https?:\/\//i.test(url)) continue
    let domain: string
    try {
      domain = new URL(url).hostname
    } catch {
      continue
    }
    out.push({ url, domain, alt: match[1] ?? '' })
  }
  return out
}

/** The line that replaces a refused embed, naming what was refused (rule 5). */
export function embedPlaceholder(alt: string, domain: string): string {
  const label = alt.trim().length > 0 ? alt.trim() : 'media'
  return `_${label} (from ${domain}, not loaded on this site)_`
}

/**
 * Rewrite the images of one published page (rules 5 and 7).
 *
 * A site asset the owner included becomes the site's own address. An external image whose domain
 * the owner opted in stays. Anything else becomes its alt text in place of the picture, so the
 * page reads whole with third-party loads blocked.
 */
export function rewriteSiteImages(
  markdown: string,
  opts: {
    /** Published site assets keyed by the original markdown URL (`/api/images/12`). */
    assets: ReadonlyMap<string, string>
    basePath: string
    allowedDomains: readonly string[]
  },
): { markdown: string; blocked: string[] } {
  const allowed = new Set(opts.allowedDomains.map((d) => d.toLowerCase()))
  const blocked: string[] = []
  const out = markdown.replace(IMAGE_MD, (whole, alt: string, src: string) => {
    const own = opts.assets.get(src)
    if (own !== undefined) return `![${alt}](${opts.basePath.replace(/\/$/, '')}/assets/${own})`
    if (/^https?:\/\//i.test(src)) {
      let domain = ''
      try {
        domain = new URL(src).hostname
      } catch {
        domain = ''
      }
      if (domain !== '' && allowed.has(domain.toLowerCase())) return whole
      if (!blocked.includes(domain)) blocked.push(domain)
      return embedPlaceholder(alt, domain || 'an external site')
    }
    // A workspace image the site does not include publishes its alt text, not the private path.
    if (src.startsWith('/api/')) {
      if (!blocked.includes(src)) blocked.push(src)
      return alt.trim()
    }
    return whole
  })
  return { markdown: out, blocked }
}

/**
 * Parse one HTTP Range header against a known size (rule 8: video and audio serve with range
 * requests). Returns the byte window to answer with, or null for an unsatisfiable range.
 */
export function parseByteRange(
  header: string | null,
  size: number,
): { start: number; end: number } | null {
  if (header === null) return { start: 0, end: size - 1 }
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim())
  if (!match || (match[1] === '' && match[2] === '')) return null
  if (match[1] === '') {
    const count = Number(match[2])
    if (!Number.isSafeInteger(count) || count <= 0) return null
    return { start: Math.max(0, size - count), end: size - 1 }
  }
  const start = Number(match[1])
  const end = match[2] === '' ? size - 1 : Number(match[2])
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size)
    return null
  return { start, end: Math.min(end, size - 1) }
}
