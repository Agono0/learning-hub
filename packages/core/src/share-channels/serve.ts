/**
 * @file serve.ts
 * @description The one response builder every channel host uses to serve
 * `GET /share/channels/<id>/manifest`.
 *
 * Order matters and is part of the contract: an invite-only channel is
 * authorized BEFORE any manifest content, ETag or conditional (304) handling
 * is produced, so an unauthenticated caller learns nothing, not even whether
 * a version changed. Invite responses are never cacheable and carry no ETag;
 * link channels get an ETag from the current version checksum.
 */
import type { ChannelManifest } from './engine'
import { isInviteTokenFormat } from './invites'

export interface ManifestServeResult {
  status: 200 | 304 | 404
  headers: Record<string, string>
  body: string | null
}

const JSON_TYPE = 'application/json; charset=utf-8'

function notFound(): ManifestServeResult {
  return {
    status: 404,
    headers: { 'content-type': JSON_TYPE, 'cache-control': 'no-store' },
    body: null,
  }
}

export function serveChannelManifest(input: {
  manifest: ChannelManifest | null | undefined
  token?: string | null
  /** Host-side check against its active invite hashes. */
  isInviteAllowed?: (token: string) => boolean
  ifNoneMatch?: string | null
}): ManifestServeResult {
  const manifest = input.manifest
  if (!manifest) return notFound()

  if (manifest.visibility === 'invite') {
    const token = (input.token ?? '').trim()
    if (token === '' || !isInviteTokenFormat(token)) return notFound()
    if (!input.isInviteAllowed?.(token)) return notFound()
    return {
      status: 200,
      headers: { 'content-type': JSON_TYPE, 'cache-control': 'no-store' },
      body: JSON.stringify(manifest),
    }
  }

  const current = manifest.versions.find((v) => v.version === manifest.currentVersion)
  const etag = `"${current?.checksum ?? `v${manifest.currentVersion}`}"`
  const headers = {
    'content-type': JSON_TYPE,
    etag,
    'cache-control': 'public, max-age=60',
  }
  if ((input.ifNoneMatch ?? '').trim() === etag) return { status: 304, headers, body: null }
  return { status: 200, headers, body: JSON.stringify(manifest) }
}
