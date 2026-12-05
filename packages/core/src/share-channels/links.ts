/**
 * @file links.ts
 * @description Share links for lh-share/v2 channels (pure, no I/O).
 *
 * A share link carries everything a subscriber needs to preview and join a
 * channel: the channel id, the origin that hosts the manifest, and, for
 * invite-only channels, the invite token. The token rides in the URL
 * FRAGMENT so it is never sent to a web server, never lands in access logs
 * and never leaks through a Referer header. The join page reads it and hands
 * it to the host as the `x-lh-invite-token` header.
 *
 * A pasted manifest JSON is still accepted by {@link parseShareTarget} so the
 * manual, fully offline path keeps working next to links.
 */

export const SHARE_LINK_PATH = '/shared/join'

/** Link format version. Bump only on a breaking change to the parameters. */
export const SHARE_LINK_VERSION = '2'

export interface ShareLinkParts {
  channelId: string
  /** Origin that serves GET /share/channels/<id>/manifest. Defaults to the link origin. */
  hostBaseUrl?: string
  inviteToken?: string
}

export type ParsedShareTarget =
  | { kind: 'link'; parts: ShareLinkParts }
  | { kind: 'manifest'; value: unknown }
  | { kind: 'invalid'; reason: string }

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])
const PARSE_BASE = 'https://share-link.invalid'

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '')
}

/**
 * Normalize a channel host URL: https only (plain http for loopback hosts,
 * which the transport's own host policy allows for local development), no
 * credentials, no query, no fragment, no trailing slash.
 */
export function normalizeHostBaseUrl(input: string): string | null {
  const trimmed = input.trim()
  if (trimmed === '') return null
  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  if (url.protocol === 'http:' && !LOOPBACK_HOSTS.has(url.hostname)) return null
  if (url.username !== '' || url.password !== '') return null
  if (url.search !== '' || url.hash !== '') return null
  const path = stripTrailingSlash(url.pathname)
  return `${url.protocol}//${url.host}${path === '' ? '' : path}`
}

/**
 * Build a share link. `origin` is the app origin the subscriber opens; the
 * manifest host defaults to that same origin and is only written into the
 * link when it differs.
 */
export function buildShareLink(input: {
  origin: string
  channelId: string
  hostBaseUrl?: string
  inviteToken?: string
}): string {
  const origin = normalizeHostBaseUrl(input.origin)
  if (!origin) throw new Error('share links need an https origin')
  const channelId = input.channelId.trim()
  if (channelId === '') throw new Error('share links need a channel id')
  const hostBaseUrl = normalizeHostBaseUrl(input.hostBaseUrl ?? input.origin)
  if (!hostBaseUrl) throw new Error('the channel host must be https (http is loopback only)')
  const params = new URLSearchParams({ v: SHARE_LINK_VERSION, c: channelId })
  if (hostBaseUrl !== origin) params.set('h', hostBaseUrl)
  const token = (input.inviteToken ?? '').trim()
  const fragment = token === '' ? '' : `#${new URLSearchParams({ t: token }).toString()}`
  return `${origin}${SHARE_LINK_PATH}?${params.toString()}${fragment}`
}

function isManifestLike(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return (
    typeof record['channelId'] === 'string' &&
    typeof record['currentVersion'] === 'number' &&
    Array.isArray(record['versions'])
  )
}

/** Parse a pasted share link or manifest. Never throws. */
export function parseShareTarget(text: string): ParsedShareTarget {
  const trimmed = text.trim()
  if (trimmed === '') {
    return { kind: 'invalid', reason: 'Paste a share link or a channel manifest.' }
  }
  if (trimmed.startsWith('{')) {
    try {
      const value = JSON.parse(trimmed) as unknown
      if (isManifestLike(value)) return { kind: 'manifest', value }
      return { kind: 'invalid', reason: 'That JSON is not a channel manifest.' }
    } catch {
      return { kind: 'invalid', reason: 'That is not valid JSON.' }
    }
  }
  let url: URL
  try {
    url = new URL(trimmed, PARSE_BASE)
  } catch {
    return { kind: 'invalid', reason: 'That is not a link.' }
  }
  if (!stripTrailingSlash(url.pathname).endsWith(SHARE_LINK_PATH)) {
    return {
      kind: 'invalid',
      reason: `Share links look like https://<host>${SHARE_LINK_PATH}?v=2&c=<channel>`,
    }
  }
  const version = url.searchParams.get('v')
  if (version !== null && version !== SHARE_LINK_VERSION) {
    return {
      kind: 'invalid',
      reason: `That link uses share format v${version}; this app reads v${SHARE_LINK_VERSION}.`,
    }
  }
  const channelId = (url.searchParams.get('c') ?? '').trim()
  if (channelId === '') return { kind: 'invalid', reason: 'That link is missing its channel id.' }
  const hostParam = url.searchParams.get('h')
  let hostBaseUrl: string | null
  if (hostParam !== null) {
    hostBaseUrl = normalizeHostBaseUrl(hostParam)
    if (!hostBaseUrl) {
      return { kind: 'invalid', reason: 'That link points at a host this app will not fetch from.' }
    }
  } else {
    hostBaseUrl = url.origin === PARSE_BASE ? null : normalizeHostBaseUrl(url.origin)
  }
  const fragmentToken = new URLSearchParams(url.hash.replace(/^#/, '')).get('t') ?? ''
  const queryToken = url.searchParams.get('t') ?? ''
  const inviteToken = (fragmentToken || queryToken).trim()
  return {
    kind: 'link',
    parts: {
      channelId,
      ...(hostBaseUrl ? { hostBaseUrl } : {}),
      ...(inviteToken !== '' ? { inviteToken } : {}),
    },
  }
}
