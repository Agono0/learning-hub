/**
 * Links and previews in group messages (spec 21 SOC-1707). Pure rules, no network of its own: the
 * fetch is a function the caller passes in, so the policy can be tested without opening a socket.
 *
 * Two things this refuses by construction. A preview is never fetched from a host that has not passed
 * the same host check share channels use, so a failing host costs no request at all. And the fetch
 * carries no cookies, no referrer and no account: the headers are built here, and a caller cannot add
 * to them, because the fetcher receives exactly what this file decides.
 *
 * The preview text is filtered before it is stored, because a host can return any text at all. A
 * preview that was filtered is kept with the fact that it was, and a preview that is refused is kept
 * as a refusal with its reason, which is the moderation path: the reader sees a plain link, and the
 * refusal is a record rather than a silence.
 */
import { filterContentSafety } from '../online/index'
import { checkHostUrl, classifyIp, MAX_REDIRECT_HOPS } from '../share-channels/host-policy'

/** How long a stored preview is used before it is fetched again (spec SOC-1707 rule 7, proposal 24h). */
export const PREVIEW_TTL_MS = 24 * 60 * 60 * 1000

/** The longest preview text kept, so a host cannot fill a page with one card. */
export const PREVIEW_TEXT_LIMIT = 300

export type PreviewRefusalReason =
  | 'host_refused'
  | 'not_a_link'
  | 'fetch_failed'
  | 'too_many_redirects'
  | 'blocked_text'
  /** The host name passed the string check and then resolved to an address that is not public. */
  | 'private_host'

export interface LinkPreview {
  /** The absolute URL as the message carried it. */
  url: string
  /** The host, shown in full and never shortened. */
  host: string
  title: string
  description: string
  /** When the preview was fetched, as an ISO string, or null for a link with no card. */
  fetchedAt: string | null
  state: 'ready' | 'refused' | 'pending'
  /** True when the safety filter changed the text before it was stored. */
  filtered: boolean
  /** Why there is no card, for the refusal record. Never shown to the reader as an error. */
  refusal: PreviewRefusalReason | null
}

/** The share card a link to the app's own share route becomes, per SOC-1201. */
export interface ShareCard {
  kind: 'share'
  channelTitle: string
  url: string
}

export interface PreviewFetchRequest {
  url: string
  /** Always empty: the fetch carries no cookies and no referrer. */
  headers: Record<string, string>
  redirect: 'manual'
  maxRedirectHops: number
}

/**
 * Resolves a host name to the addresses it points at, so the check is on what the socket would connect
 * to rather than on the string. The runtime supplies this; core stays pure and the tests supply a fake.
 */
export type PreviewHostResolver = (hostname: string) => Promise<string[]>

/**
 * True when any address a host resolves to is not public unicast. A single private answer refuses the
 * host: a name that points at both a public and a private address is a name that can be made to point
 * only at the private one a moment later.
 */
export function addressesRefused(addresses: string[]): string | null {
  for (const address of addresses) {
    const reason = classifyIp(address)
    if (reason === 'not-an-ip') continue
    if (reason !== null) return reason
  }
  return null
}

export type PreviewFetcher = (request: PreviewFetchRequest) => Promise<{
  status: number
  location?: string | null
  body?: string
}>

const LINK_PATTERN = /\bhttps?:\/\/[^\s<>"']+/i

/** The first link in a message body, or null. A message with no link has nothing to preview. */
export function firstLink(body: string): string | null {
  const match = LINK_PATTERN.exec(body)
  return match ? match[0] : null
}

/** Every link in a body, in the order they appear, without duplicates. */
export function linksIn(body: string): string[] {
  const found = body.match(new RegExp(LINK_PATTERN.source, 'gi')) ?? []
  return [...new Set(found)]
}

const truncate = (value: string) =>
  value.length > PREVIEW_TEXT_LIMIT ? value.slice(0, PREVIEW_TEXT_LIMIT) : value

/**
 * The fetch request for a URL that passed the host check. Headers are empty on purpose: no cookie, no
 * referrer, no user agent naming the reader's account. Redirects are not followed by the fetcher; this
 * file walks them, up to `MAX_REDIRECT_HOPS`, and re-checks the host at every hop.
 */
export function previewRequest(url: URL): PreviewFetchRequest {
  return {
    url: url.toString(),
    headers: {},
    redirect: 'manual',
    maxRedirectHops: MAX_REDIRECT_HOPS,
  }
}

function plainLink(url: string, refusal: PreviewRefusalReason): LinkPreview {
  let host = ''
  try {
    host = new URL(url).hostname
  } catch {
    host = ''
  }
  return {
    url,
    host,
    title: '',
    description: '',
    fetchedAt: null,
    state: 'refused',
    filtered: false,
    refusal,
  }
}

/** The smallest thing that reads a page's title and description. No HTML parser, no script execution. */
function readMeta(html: string): { title?: string; description?: string } {
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]
  const description =
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i.exec(html)?.[1] ??
    /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']*)["']/i.exec(html)?.[1]
  const decode = (value: string) =>
    value
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim()
  return {
    title: title ? decode(title) : undefined,
    description: description ? decode(description) : undefined,
  }
}

/**
 * Builds a preview for one link. A host that fails the check returns a plain link with no fetch, no
 * card and no error for the reader; the refusal is recorded so it can be counted.
 */
export async function linkPreview(
  rawUrl: string,
  fetchPreview: PreviewFetcher,
  now: Date = new Date(),
  options: { resolveHost?: PreviewHostResolver } = {},
): Promise<LinkPreview> {
  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    return plainLink(rawUrl, 'not_a_link')
  }

  const verdict = checkHostUrl(url)
  if (!verdict.ok) return plainLink(rawUrl, 'host_refused')

  let current = verdict.url
  let response: Awaited<ReturnType<PreviewFetcher>> | null = null
  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop += 1) {
    // The string check above cannot see where a name points. This resolves the host this hop would
    // connect to, every hop, and refuses a name that answers with any address that is not public: a
    // loopback or private answer is the whole attack, and a name that answered publicly once can answer
    // privately on the next hop.
    if (options.resolveHost) {
      let addresses: string[]
      try {
        addresses = await options.resolveHost(current.hostname)
      } catch {
        return plainLink(rawUrl, 'fetch_failed')
      }
      if (addresses.length === 0) return plainLink(rawUrl, 'fetch_failed')
      if (addressesRefused(addresses) !== null) return plainLink(rawUrl, 'private_host')
    }
    try {
      response = await fetchPreview(previewRequest(current))
    } catch {
      return plainLink(rawUrl, 'fetch_failed')
    }
    if (!response || typeof response.status !== 'number') return plainLink(rawUrl, 'fetch_failed')
    if (response.status < 300 || response.status >= 400 || !response.location) break
    if (hop === MAX_REDIRECT_HOPS) return plainLink(rawUrl, 'too_many_redirects')
    let next: URL
    try {
      next = new URL(response.location, current)
    } catch {
      return plainLink(rawUrl, 'fetch_failed')
    }
    const hopVerdict = checkHostUrl(next)
    if (!hopVerdict.ok) return plainLink(rawUrl, 'host_refused')
    current = hopVerdict.url
    response = null
  }

  if (!response || response.status < 200 || response.status >= 300) {
    return plainLink(rawUrl, 'fetch_failed')
  }

  const meta = readMeta(response.body ?? '')
  const title = filterContentSafety(truncate(meta.title ?? current.hostname))
  const description = filterContentSafety(truncate(meta.description ?? ''))
  const filtered = !title.isClean || !description.isClean
  if (title.clean.trim() === '' && description.clean.trim() === '') {
    return plainLink(rawUrl, 'blocked_text')
  }

  return {
    url: rawUrl,
    host: current.hostname,
    title: title.clean,
    description: description.clean,
    fetchedAt: now.toISOString(),
    state: 'ready',
    filtered,
    refusal: null,
  }
}

/** True while a stored preview is still inside its stated period. A host change is not chased. */
export function previewIsFresh(preview: LinkPreview, now: Date): boolean {
  if (!preview.fetchedAt) return false
  const fetched = Date.parse(preview.fetchedAt)
  return Number.isFinite(fetched) && now.getTime() - fetched < PREVIEW_TTL_MS
}

/**
 * The card to show: a share card for a link to the app's own share route, the preview when it is
 * ready and fresh, and the plain link with its host otherwise. The reader is never shown an error for
 * a host that refused to be previewed.
 */
export function previewCard(
  preview: LinkPreview,
  options: { sharePrefix?: string; channelTitle?: string; now?: Date } = {},
): LinkPreview | ShareCard {
  const sharePrefix = options.sharePrefix ?? '/s/'
  try {
    const url = new URL(preview.url)
    if (url.pathname.startsWith(sharePrefix) && options.channelTitle) {
      return { kind: 'share', channelTitle: options.channelTitle, url: preview.url }
    }
  } catch {
    // A link that is not a URL falls through to the plain card.
  }
  if (preview.state === 'ready' && previewIsFresh(preview, options.now ?? new Date()))
    return preview
  return { ...preview, state: preview.state === 'ready' ? 'pending' : preview.state }
}
