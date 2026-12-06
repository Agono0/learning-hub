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
  kind: 'video' | 'audio' | 'map' | 'slide' | 'code'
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
  },
  {
    id: 'vimeo',
    name: 'Vimeo',
    hosts: ['vimeo.com', '*.vimeo.com'],
    template: 'https://player.vimeo.com/video/{id}',
    sandbox: ['allow-scripts', 'allow-same-origin'],
    termsUrl: 'https://vimeo.com/terms',
    kind: 'video',
  },
  {
    id: 'soundcloud',
    name: 'SoundCloud',
    hosts: ['soundcloud.com', '*.soundcloud.com'],
    template: 'https://w.soundcloud.com/player/?url={id}',
    sandbox: ['allow-scripts'],
    termsUrl: 'https://soundcloud.com/terms-of-use',
    kind: 'audio',
  },
  {
    id: 'openstreetmap',
    name: 'OpenStreetMap',
    hosts: ['openstreetmap.org', '*.openstreetmap.org'],
    template: 'https://www.openstreetmap.org/export/embed.html?id={id}',
    sandbox: ['allow-scripts', 'allow-same-origin'],
    termsUrl: 'https://www.openstreetmap.org/copyright',
    kind: 'map',
  },
  {
    id: 'figma',
    name: 'Figma',
    hosts: ['figma.com', '*.figma.com'],
    template: 'https://www.figma.com/embed?embed_host=learninghub&url={id}',
    sandbox: ['allow-scripts', 'allow-same-origin', 'allow-popups'],
    termsUrl: 'https://www.figma.com/legal/tos/',
    kind: 'slide',
  },
  {
    id: 'codepen',
    name: 'CodePen',
    hosts: ['codepen.io', '*.codepen.io'],
    template: 'https://codepen.io/embed/{id}',
    sandbox: ['allow-scripts', 'allow-same-origin'],
    termsUrl: 'https://codepen.io/terms',
    kind: 'code',
  },
]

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
  | { kind: 'bookmark'; reason: 'unlisted-host' | 'no-id' }

/** A host not on the list, or one with no usable id, renders as a bookmark card. */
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
    const listed = (input.workspaceHosts ?? []).some((h) => hostMatches(h, u.hostname))
    return listed
      ? { kind: 'bookmark', reason: 'no-id' }
      : { kind: 'bookmark', reason: 'unlisted-host' }
  }
  const id = u.searchParams.get('v') ?? u.pathname.split('/').filter(Boolean).pop()
  if (!id) return { kind: 'bookmark', reason: 'no-id' }
  return {
    kind: 'frame',
    providerId: provider.id,
    src: provider.template.replace('{id}', encodeURIComponent(id)),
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
