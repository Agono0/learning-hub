/**
 * Which gist URL forms a friend's stats may be read from, and the exact URL to fetch for each.
 *
 * Pure: no imports, no network. It decides *what* may be fetched; `boundedFetchText` decides
 * *how* (scheme, address, redirect and size policy). Keeping the two apart is what stops a
 * substring match from standing in for a host check.
 */
export type GistSource = { kind: 'raw'; url: string } | { kind: 'api'; url: string }

const RAW_HOST = 'gist.githubusercontent.com'
const SHARE_HOST = 'gist.github.com'
const API_HOST = 'api.github.com'
/** Gist ids are lowercase hex. */
const GIST_ID = /^[0-9a-f]{5,64}$/
/**
 * A raw gist path is /<user>/<id>/raw/<ref>/<file>, and the bare /<user>/<id>/raw is the same file:
 * GitHub answers it with the content itself, no redirect, which is the shape the Add Friend field
 * suggests. Both are accepted; anything else on the raw host is not a raw gist.
 */
const RAW_PATH = /^\/[A-Za-z0-9-]+\/[0-9a-f]{5,64}\/raw(?:\/|$)/

export function gistSource(raw: string): GistSource | null {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:') return null
  if (url.username || url.password) return null
  const host = url.hostname.toLowerCase().replace(/\.$/, '')
  if (host === RAW_HOST) {
    return RAW_PATH.test(url.pathname) ? { kind: 'raw', url: url.href } : null
  }
  if (host === SHARE_HOST || host === API_HOST) {
    const id = url.pathname.split('/').filter(Boolean).pop() ?? ''
    return GIST_ID.test(id) ? { kind: 'api', url: `https://${API_HOST}/gists/${id}` } : null
  }
  return null
}
