/**
 * Embed block rules (BLK-053.1, BLK-053.2, BLK-267).
 *
 * An embed is a carrier line `<!--lh:block {"type":"embed","props":{"url":...,"provider":...}}-->url`.
 * Only hosts in `EMBED_PROVIDERS` embed; any other address stays a bookmark card. The provider list
 * is data: URL patterns, the address the iframe loads and the minimum `sandbox` tokens it needs.
 * Nothing here touches the DOM, so the editor, the public reader and print share one rule.
 */

export interface EmbedProvider {
  id: string
  /** Hosts, lower case, without `www.`. A subdomain of a listed host does not match. */
  hosts: readonly string[]
  /** Builds the iframe address from a parsed page address, or null when the path is not embeddable. */
  build: (u: URL) => string | null
  /** The smallest `sandbox` token list the provider's player needs. Never `allow-top-navigation`. */
  sandbox: readonly string[]
  /** Width over height. */
  aspect: number
}

const SAFE_ID = /^[A-Za-z0-9_-]{3,64}$/

export const EMBED_PROVIDERS: readonly EmbedProvider[] = [
  {
    id: 'youtube',
    hosts: ['youtube.com', 'm.youtube.com', 'youtu.be'],
    build: (u) => {
      const id = u.hostname === 'youtu.be' ? u.pathname.slice(1) : (u.searchParams.get('v') ?? '')
      return SAFE_ID.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null
    },
    sandbox: ['allow-scripts', 'allow-same-origin', 'allow-presentation'],
    aspect: 16 / 9,
  },
  {
    id: 'vimeo',
    hosts: ['vimeo.com'],
    build: (u) => {
      const id = u.pathname.split('/').filter(Boolean)[0] ?? ''
      return /^\d{3,12}$/.test(id) ? `https://player.vimeo.com/video/${id}` : null
    },
    sandbox: ['allow-scripts', 'allow-same-origin', 'allow-presentation'],
    aspect: 16 / 9,
  },
  {
    id: 'google-drive',
    hosts: ['drive.google.com'],
    build: (u) => {
      const m = /^\/file\/d\/([A-Za-z0-9_-]{10,80})(?:\/|$)/.exec(u.pathname)
      return m ? `https://drive.google.com/file/d/${m[1]}/preview` : null
    },
    sandbox: ['allow-scripts', 'allow-same-origin'],
    aspect: 4 / 3,
  },
  {
    id: 'figma',
    hosts: ['figma.com'],
    build: (u) =>
      /^\/(file|design|proto|board)\//.test(u.pathname)
        ? `https://www.figma.com/embed?embed_host=learning-hub&url=${encodeURIComponent(u.href)}`
        : null,
    sandbox: ['allow-scripts', 'allow-same-origin'],
    aspect: 16 / 10,
  },
  {
    id: 'spotify',
    hosts: ['open.spotify.com'],
    build: (u) => {
      const m = /^\/(track|album|playlist|episode|show)\/([A-Za-z0-9]{10,32})$/.exec(u.pathname)
      return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : null
    },
    sandbox: ['allow-scripts', 'allow-same-origin'],
    aspect: 3 / 1,
  },
]

export interface EmbedTarget {
  provider: string
  /** The page address the author pasted (http or https only). */
  url: string
  /** The address the iframe loads. */
  src: string
  sandbox: string
  aspect: number
}

function parseHttp(raw: string): URL | null {
  try {
    const u = new URL(raw.trim())
    return u.protocol === 'https:' || u.protocol === 'http:' ? u : null
  } catch {
    return null
  }
}

/** Resolve an address to an embed, or null when the host is not allowlisted or the path is not embeddable. */
export function resolveEmbed(raw: string): EmbedTarget | null {
  const u = parseHttp(raw)
  if (!u || u.username || u.password) return null
  const host = u.hostname.toLowerCase().replace(/^www\./, '')
  const provider = EMBED_PROVIDERS.find((p) => p.hosts.includes(host))
  if (!provider) return null
  const src = provider.build(u)
  if (!src) return null
  return {
    provider: provider.id,
    url: u.href,
    src,
    sandbox: provider.sandbox.join(' '),
    aspect: provider.aspect,
  }
}

/** Origins an iframe may load from. The CSP `frame-src` directive is built from this one list. */
export const EMBED_FRAME_ORIGINS: readonly string[] = [
  'https://drive.google.com',
  'https://open.spotify.com',
  'https://player.vimeo.com',
  'https://www.figma.com',
  'https://www.youtube-nocookie.com',
]

export const EMBED_FRAME_SRC_DIRECTIVE = `frame-src ${EMBED_FRAME_ORIGINS.join(' ')}`

/**
 * What a pasted address becomes: an embed when its host is allowlisted, else a bookmark carrier
 * (BLK-053 acceptance: others become bookmarks). Null when the text is not an http(s) address.
 */
export function embedOrBookmarkMarkdown(raw: string): string | null {
  const u = parseHttp(raw)
  if (!u) return null
  const target = resolveEmbed(raw)
  const esc = (v: unknown) => JSON.stringify(v).replace(/-->/g, '--\\u003e')
  if (target) {
    return `<!--lh:block ${esc({ type: 'embed', props: { url: target.url, provider: target.provider } })}-->${target.url}`
  }
  return `<!--lh:block ${esc({ type: 'bookmark', props: { url: u.href } })}-->${u.href}`
}

/** The aspect ratio as a CSS `aspect-ratio` value. */
export function embedAspectCss(aspect: number): string {
  return `${Math.round(aspect * 1000)} / 1000`
}

const CARRIER_RE = /^<!--lh:block (\{.*?\})-->(.*)$/

function carrierOf(line: string): { type: string; props: Record<string, unknown> } | null {
  const m = CARRIER_RE.exec(line)
  if (!m) return null
  try {
    const o = JSON.parse(m[1]!) as { type?: unknown; props?: Record<string, unknown> }
    return typeof o.type === 'string' ? { type: o.type, props: o.props ?? {} } : null
  } catch {
    return null
  }
}

/** True for an `embed` carrier line (live-preview splitting uses this). */
export function isEmbedLine(line: string): boolean {
  return carrierOf(line)?.type === 'embed'
}

export interface EmbedCard {
  /** The stored address; empty for a block that has none yet. */
  url: string
  provider: string
  /** The sandboxed player, or null when the address is empty or its host is not allowlisted. */
  target: EmbedTarget | null
  height: number | null
}

/** Parse an `embed` segment. Null when the first line is not an embed carrier. */
export function parseEmbed(source: string): EmbedCard | null {
  const first = source.replace(/\r\n?/g, '\n').split('\n')[0] ?? ''
  const c = carrierOf(first)
  if (!c || c.type !== 'embed') return null
  const url = typeof c.props.url === 'string' ? c.props.url.trim() : ''
  const h = c.props.height
  return {
    url,
    provider: typeof c.props.provider === 'string' ? c.props.provider : '',
    target: url ? resolveEmbed(url) : null,
    height: typeof h === 'number' && h >= 100 && h <= 1600 ? h : null,
  }
}
