/**
 * Bookmark card rules for the live-preview editor (BLK-051.1, BLK-051.3, BLK-391, BLK-393).
 *
 * A bookmark is one carrier line:
 *   <!--lh:block {"type":"bookmark","props":{"url":"https://example.com/a","title":"..."}}-->https://example.com/a
 * The visible text after the carrier is the URL, so a tool that ignores comments still shows a
 * plain link. Only `http` and `https` addresses become cards: anything else (`javascript:`,
 * `data:`, `file:`) is refused so a card can never carry a script link.
 */

export interface BookmarkCard {
  /** The normalized address the card opens. */
  url: string
  /** Host name without a leading `www.`, always present when `url` is. */
  host: string
  /** Fetched title, or the host when nothing was fetched (BLK-391: a plain link card, no error wall). */
  title: string
  description: string
  /** True when a title came from a fetch; false is the plain fallback card. */
  fetched: boolean
  fetchedAt: string | null
}

const LINE_RE = /^<!--lh:block (\{.*?\})-->(.*)$/
const SHORT_MAX = 300

/** Normalize a web address: http or https only, no credentials, no fragment-only or empty host. */
export function safeBookmarkUrl(raw: string): string | null {
  const text = raw.trim()
  if (text === '' || /\s/.test(text)) return null
  let u: URL
  try {
    u = new URL(text)
  } catch {
    return null
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null
  if (u.hostname === '' || u.username !== '' || u.password !== '') return null
  return u.toString()
}

export function bookmarkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '')
  } catch {
    return ''
  }
}

function clip(v: unknown): string {
  return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, SHORT_MAX) : ''
}

/** True for a bookmark carrier line. */
export function isBookmarkLine(line: string): boolean {
  const m = LINE_RE.exec(line)
  if (!m) return false
  try {
    return (JSON.parse(m[1]!) as { type?: unknown }).type === 'bookmark'
  } catch {
    return false
  }
}

/** Parse a bookmark line. Null when it is not one or its address is not a safe web address. */
export function parseBookmark(source: string): BookmarkCard | null {
  const m = LINE_RE.exec(source.split('\n')[0] ?? '')
  if (!m) return null
  let props: Record<string, unknown>
  try {
    const o = JSON.parse(m[1]!) as { type?: unknown; props?: Record<string, unknown> }
    if (o.type !== 'bookmark') return null
    props = o.props ?? {}
  } catch {
    return null
  }
  const url = safeBookmarkUrl(typeof props.url === 'string' ? props.url : m[2]!)
  if (!url) return null
  const host = bookmarkHost(url)
  const title = clip(props.title)
  return {
    url,
    host,
    title: title === '' ? host : title,
    description: clip(props.description),
    fetched: title !== '',
    fetchedAt: typeof props.fetchedAt === 'string' ? props.fetchedAt : null,
  }
}

/** Markdown for a new bookmark (the slash menu and "turn link into bookmark" write this). */
export function bookmarkMarkdown(
  rawUrl: string,
  meta: { title?: string; description?: string; fetchedAt?: string } = {},
): string | null {
  const url = safeBookmarkUrl(rawUrl)
  if (!url) return null
  const props: Record<string, string> = { url }
  if (meta.title) props.title = clip(meta.title)
  if (meta.description) props.description = clip(meta.description)
  if (meta.fetchedAt) props.fetchedAt = meta.fetchedAt
  return `<!--lh:block ${JSON.stringify({ type: 'bookmark', props }).replace(/-->/g, '--\\u003e')}-->${url}`
}

/**
 * BLK-051.3: a paragraph that is only one web address, bare or as `[text](url)`, can become a
 * bookmark. Returns the bookmark Markdown, or null when the line holds anything else.
 */
export function linkLineToBookmark(line: string): string | null {
  const t = line.trim()
  const md = /^\[([^\]]*)\]\(([^)\s]+)\)$/.exec(t)
  if (md) return bookmarkMarkdown(md[2]!, { title: md[1]! })
  return bookmarkMarkdown(t)
}

/** The bookmark back as a plain Markdown link (BLK-051.3, turning a card into a link). */
export function bookmarkToLinkLine(source: string): string | null {
  const c = parseBookmark(source)
  if (!c) return null
  return c.fetched ? `[${c.title.replace(/([[\]])/g, '\\$1')}](${c.url})` : c.url
}
