/**
 * Embed block rules (BLK-053.1, BLK-053.2, BLK-267).
 *
 * An embed is a carrier line `<!--lh:block {"type":"embed","props":{"url":...,"provider":...}}-->url`.
 * Only hosts on the provider list embed; any other address stays a bookmark card. The list is
 * `embeds/hosts.ts` (KNW-350), the single source for what may be framed, so the settings panel,
 * the editor, the public reader and the CSP data all read one answer. Nothing here touches the DOM.
 */

import { EMBED_PROVIDERS, decideEmbed, frameHostOrigins, frameOrigins } from '../embeds/hosts'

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

/**
 * Resolve an address to an embed, or null when the host is not on the provider list or the path
 * has no usable id. The list is `embeds/hosts.ts` (KNW-350), the one place that decides what may
 * be framed: https only, strict per-provider ids, no credentials in the address.
 */
export function resolveEmbed(raw: string): EmbedTarget | null {
  const u = parseHttp(raw)
  if (!u || u.username || u.password) return null
  const decision = decideEmbed({ url: u.href })
  if (decision.kind !== 'frame') return null
  const provider = EMBED_PROVIDERS.find((p) => p.id === decision.providerId)!
  return {
    provider: provider.id,
    url: u.href,
    src: decision.src,
    sandbox: decision.sandbox.join(' '),
    aspect: provider.aspect,
  }
}

/** The origin of each provider's embed template, from the one list that decides what may be framed. */
export const EMBED_FRAME_ORIGINS: readonly string[] = frameOrigins()

/**
 * The exact `frame-src` the app sends, built here so the header and the assertion on it are one
 * string. `'self'` first, then one entry per provider host pattern. `apps/web/next.config.ts` sends
 * this constant and rebuilds nothing, so a provider added to `EMBED_PROVIDERS` reaches the header
 * and the test that pins it in the same edit. Before this, the app built its own origins string and
 * this constant was derived from `frameOrigins()`, so the two had already drifted: the header sent
 * the host patterns, the constant asserted the template origins, and the constant omitted `'self'`.
 */
export const EMBED_FRAME_SRC_DIRECTIVE = `frame-src ${["'self'", ...frameHostOrigins()].join(' ')}`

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
