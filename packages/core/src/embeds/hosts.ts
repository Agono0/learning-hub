/**
 * Embed providers and workspace host safety (spec 05.25 KNW-350).
 *
 * The provider list is data: a name, host patterns, an embed address template
 * and the sandbox flags the frame may carry, plus the terms link for the
 * provider. A host that is not on the list renders as a bookmark card, never
 * as a frame. An admin may add a host to the workspace list with a typed
 * confirmation that names the host, and the host must use https. A host can
 * be removed at once and its embeds fall back to bookmark cards. No wildcard
 * that matches an entire top level domain is accepted.
 *
 * Pure: no storage, no network.
 */

export interface EmbedProvider {
  id: string
  name: string
  /** Host patterns, exact or `*.example.com`. */
  hosts: readonly string[]
  /** The embed address, with `{id}` standing for the provider id. */
  template: string
  sandbox: readonly string[]
  termsUrl: string
  kind: 'video' | 'audio' | 'map' | 'slide' | 'code' | 'file' | 'music'
  /** Width over height of the frame when the block sets no height. */
  aspect: number
  /**
   * The id that goes in `template`, read from the page address, or null when the path is not
   * embeddable. Absent: the `v` parameter, else the last path segment, and it must look like an id.
   */
  idOf?: (u: URL) => string | null
  /** Builds the whole frame address itself, for a provider whose address is not one `{id}`. */
  build?: (u: URL) => string | null
}

const SAFE_ID = /^[A-Za-z0-9_-]{3,64}$/

function defaultId(u: URL): string | null {
  const id = u.searchParams.get('v') ?? u.pathname.split('/').filter(Boolean).pop() ?? ''
  return SAFE_ID.test(id) ? id : null
}

/** Free to embed, each with its terms link. */
export const EMBED_PROVIDERS: readonly EmbedProvider[] = [
  {
    id: 'youtube',
    name: 'YouTube',
    // youtube-nocookie is the same provider on the privacy-preserving host: the embed template
    // already points there, and the ambient scene background frames
    // https://www.youtube-nocookie.com/embed/<id> directly (components/ambient/SceneBackground.tsx).
    // Both entries are needed - the bare domain and the wildcard - because a CSP `*.host` source
    // matches subdomains but not the bare host, and the component renders the `www.` one.
    hosts: [
      'youtube.com',
      '*.youtube.com',
      'youtu.be',
      'youtube-nocookie.com',
      '*.youtube-nocookie.com',
    ],
    template: 'https://www.youtube-nocookie.com/embed/{id}',
    sandbox: ['allow-scripts', 'allow-same-origin', 'allow-presentation'],
    termsUrl: 'https://www.youtube.com/t/terms',
    kind: 'video',
    aspect: 16 / 9,
    idOf: (u) => {
      const id =
        u.hostname === 'youtu.be'
          ? (u.pathname.split('/')[1] ?? '')
          : (u.searchParams.get('v') ?? '')
      return SAFE_ID.test(id) ? id : null
    },
  },
  {
    id: 'vimeo',
    name: 'Vimeo',
    hosts: ['vimeo.com', '*.vimeo.com'],
    template: 'https://player.vimeo.com/video/{id}',
    sandbox: ['allow-scripts', 'allow-same-origin'],
    termsUrl: 'https://vimeo.com/terms',
    kind: 'video',
    aspect: 16 / 9,
    idOf: (u) => {
      const id = u.pathname.split('/').filter(Boolean)[0] ?? ''
      return /^\d{3,12}$/.test(id) ? id : null
    },
  },
  {
    id: 'soundcloud',
    name: 'SoundCloud',
    hosts: ['soundcloud.com', '*.soundcloud.com'],
    template: 'https://w.soundcloud.com/player/?url={id}',
    sandbox: ['allow-scripts'],
    termsUrl: 'https://soundcloud.com/terms-of-use',
    kind: 'audio',
    aspect: 5 / 2,
    idOf: (u) => (u.pathname.split('/').filter(Boolean).length >= 2 ? u.href : null),
  },
  {
    id: 'openstreetmap',
    name: 'OpenStreetMap',
    hosts: ['openstreetmap.org', '*.openstreetmap.org'],
    template: 'https://www.openstreetmap.org/export/embed.html?id={id}',
    sandbox: ['allow-scripts', 'allow-same-origin'],
    termsUrl: 'https://www.openstreetmap.org/copyright',
    kind: 'map',
    aspect: 4 / 3,
  },
  {
    id: 'figma',
    name: 'Figma',
    hosts: ['figma.com', '*.figma.com'],
    template: 'https://www.figma.com/embed?embed_host=learninghub&url={id}',
    sandbox: ['allow-scripts', 'allow-same-origin', 'allow-popups'],
    termsUrl: 'https://www.figma.com/legal/tos/',
    kind: 'slide',
    aspect: 16 / 10,
    idOf: (u) => (/^\/(file|design|proto|board)\//.test(u.pathname) ? u.href : null),
  },
  {
    id: 'codepen',
    name: 'CodePen',
    hosts: ['codepen.io', '*.codepen.io'],
    template: 'https://codepen.io/embed/{id}',
    sandbox: ['allow-scripts', 'allow-same-origin'],
    termsUrl: 'https://codepen.io/terms',
    kind: 'code',
    aspect: 16 / 10,
  },
  {
    id: 'google-drive',
    name: 'Google Drive',
    hosts: ['drive.google.com'],
    template: 'https://drive.google.com/file/d/{id}/preview',
    sandbox: ['allow-scripts', 'allow-same-origin'],
    termsUrl: 'https://policies.google.com/terms',
    kind: 'file',
    aspect: 4 / 3,
    idOf: (u) => /^\/file\/d\/([A-Za-z0-9_-]{10,80})(?:\/|$)/.exec(u.pathname)?.[1] ?? null,
  },
  {
    id: 'spotify',
    name: 'Spotify',
    hosts: ['open.spotify.com'],
    template: 'https://open.spotify.com/embed/{id}',
    sandbox: ['allow-scripts', 'allow-same-origin'],
    termsUrl: 'https://www.spotify.com/legal/end-user-agreement/',
    kind: 'music',
    aspect: 3 / 1,
    build: (u) => {
      const m = /^\/(track|album|playlist|episode|show)\/([A-Za-z0-9]{10,32})$/.exec(u.pathname)
      return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : null
    },
  },
]

/** The origins a frame may load from, taken from the same list that decides what may be framed. */
export function frameOrigins(providers: readonly EmbedProvider[] = EMBED_PROVIDERS): string[] {
  return [...new Set(providers.map((p) => new URL(p.template.replace('{id}', 'x')).origin))].sort()
}

export type HostCheck =
  | { ok: true; host: string }
  | { ok: false; refused: 'https-only' | 'bad-host' | 'whole-tld' | 'confirm-mismatch' }

/** A bare host, lowercase, no scheme, no path. */
export function normalizeHost(raw: string): string | null {
  const t = raw.trim().toLowerCase()
  if (t === '') return null
  if (/^https?:\/\//.test(t)) return null
  if (!/^(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(t)) return null
  return t
}

/** No pattern may match a whole top level domain, so `*.com` and `*` are refused. */
export function isWholeTld(pattern: string): boolean {
  const h = pattern.startsWith('*.') ? pattern.slice(2) : pattern
  return h.split('.').filter((p) => p !== '').length < 2 || pattern === '*' || pattern === '*.'
}

/** An admin adds a host: https only, a real host shape, no whole-TLD wildcard, and a typed confirm that names it. */
export function addHost(input: {
  url: string
  typedConfirm: string
  workspaceHosts: readonly string[]
}): HostCheck {
  const raw = input.url.trim()
  if (!/^https:\/\//i.test(raw)) return { ok: false, refused: 'https-only' }
  const withoutScheme = raw.replace(/^https:\/\//i, '').split('/')[0] ?? ''
  const host = normalizeHost(withoutScheme)
  if (!host) return { ok: false, refused: 'bad-host' }
  if (isWholeTld(host)) return { ok: false, refused: 'whole-tld' }
  if (input.typedConfirm.trim().toLowerCase() !== host)
    return { ok: false, refused: 'confirm-mismatch' }
  if (input.workspaceHosts.includes(host)) return { ok: true, host }
  return { ok: true, host }
}

/** Exact host or one subdomain level under a `*.` pattern. */
export function hostMatches(pattern: string, host: string): boolean {
  const h = host.toLowerCase()
  const p = pattern.toLowerCase()
  if (p === h) return true
  if (p.startsWith('*.')) return h.endsWith(p.slice(1)) && h !== p.slice(2)
  return false
}

export function providerFor(
  host: string,
  providers: readonly EmbedProvider[] = EMBED_PROVIDERS,
): EmbedProvider | null {
  return providers.find((p) => p.hosts.some((pattern) => hostMatches(pattern, host))) ?? null
}

export type EmbedDecision =
  | { kind: 'frame'; providerId: string; src: string; sandbox: string[] }
  | { kind: 'bookmark'; reason: 'unlisted-host' | 'listed-host' | 'no-id' }

/**
 * A host on neither list, a host only on the workspace list, or a provider link with no usable id
 * renders as a bookmark card: a link card that opens in a new tab, never a frame.
 */
export function decideEmbed(input: {
  url: string
  workspaceHosts?: readonly string[]
  providers?: readonly EmbedProvider[]
}): EmbedDecision {
  let u: URL
  try {
    u = new URL(input.url)
  } catch {
    return { kind: 'bookmark', reason: 'unlisted-host' }
  }
  if (u.protocol !== 'https:') return { kind: 'bookmark', reason: 'unlisted-host' }
  const providers = input.providers ?? EMBED_PROVIDERS
  const provider = providerFor(u.hostname, providers)
  if (!provider) {
    // A host on the workspace list frames nothing: `frame-src` is built from EMBED_PROVIDERS alone
    // (apps/web/next.config.ts), so a frame at a provider-less origin would be refused by the app's
    // own header. The list therefore buys a link card, and the decision says that in its own words
    // instead of borrowing `no-id`, which claims the link has nothing to embed (#4791).
    const listed = (input.workspaceHosts ?? []).some((h) => hostMatches(h, u.hostname))
    return listed
      ? { kind: 'bookmark', reason: 'listed-host' }
      : { kind: 'bookmark', reason: 'unlisted-host' }
  }
  const built = provider.build ? provider.build(u) : null
  const id = provider.build ? null : (provider.idOf ?? defaultId)(u)
  if (!built && !id) return { kind: 'bookmark', reason: 'no-id' }
  return {
    kind: 'frame',
    providerId: provider.id,
    src: built ?? provider.template.replace('{id}', encodeURIComponent(id!)),
    sandbox: [...provider.sandbox],
  }
}

/** Removing a host drops it from the list at once and its embeds become bookmark cards. */
export function removeHost(
  hosts: readonly string[],
  host: string,
): { hosts: string[]; fallback: number } {
  return { hosts: hosts.filter((h) => h !== host), fallback: 0 }
}

/** Settings shows the list with the count of embeds per host. */
export function hostCounts(
  urls: readonly string[],
  hosts: readonly string[],
): { host: string; count: number }[] {
  return hosts.map((host) => ({
    host,
    count: urls.filter((raw) => {
      try {
        return hostMatches(host, new URL(raw).hostname)
      } catch {
        return false
      }
    }).length,
  }))
}
