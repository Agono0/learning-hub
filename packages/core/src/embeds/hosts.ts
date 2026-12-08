/**
 * Embed providers and host safety (spec 05.25 KNW-350).
 *
 * The provider list is data: a name, host patterns, an embed address template
 * and the sandbox flags the frame may carry, plus the terms link for the
 * provider. A host that is not on the list renders as a bookmark card, never
 * as a frame.
 *
 * This list is the whole of what can be framed: `frame-src` is built from it at
 * build time (apps/web/next.config.ts). A per-device list of extra hosts bought
 * nothing but a bookmark card, so it is gone, and with it the add and remove
 * helpers and the confirmation they needed (#4791).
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
    sandbox: ['allow-scripts', 'allow-presentation'],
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
    sandbox: ['allow-scripts'],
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
    sandbox: ['allow-scripts'],
    termsUrl: 'https://www.openstreetmap.org/copyright',
    kind: 'map',
    aspect: 4 / 3,
  },
  {
    id: 'figma',
    name: 'Figma',
    hosts: ['figma.com', '*.figma.com'],
    template: 'https://www.figma.com/embed?embed_host=learninghub&url={id}',
    sandbox: ['allow-scripts', 'allow-popups'],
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
    sandbox: ['allow-scripts'],
    termsUrl: 'https://codepen.io/terms',
    kind: 'code',
    aspect: 16 / 10,
  },
  {
    id: 'google-drive',
    name: 'Google Drive',
    hosts: ['drive.google.com'],
    template: 'https://drive.google.com/file/d/{id}/preview',
    sandbox: ['allow-scripts'],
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
    sandbox: ['allow-scripts'],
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

/**
 * The origins a `frame-src` names: one entry per provider host pattern, in provider order, with
 * `https://` in front and duplicates dropped. A `*.host` pattern stays a wildcard, because CSP
 * matches subdomains for it and not the bare host, which is why every provider lists both. This is
 * the list `EMBED_FRAME_SRC_DIRECTIVE` sends; it is not `frameOrigins()`, which holds the origin of
 * each provider's embed template instead of the hosts the provider answers on.
 */
export function frameHostOrigins(providers: readonly EmbedProvider[] = EMBED_PROVIDERS): string[] {
  const origins: string[] = []
  for (const provider of providers) {
    for (const host of provider.hosts) {
      const origin = `https://${host}`
      if (!origins.includes(origin)) origins.push(origin)
    }
  }
  return origins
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
  | { kind: 'bookmark'; reason: 'unlisted-host' | 'no-id' }

/**
 * A host outside the built-in list, or a provider link with no usable id, renders as a bookmark
 * card: a link card that opens in a new tab, never a frame. `frame-src` is built from
 * EMBED_PROVIDERS alone (apps/web/next.config.ts), so the built-in list is the whole of what can be
 * framed - which is why there is no second list to consult here (#4791).
 */
export function decideEmbed(input: {
  url: string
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
  if (!provider) return { kind: 'bookmark', reason: 'unlisted-host' }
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
