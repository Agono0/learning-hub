/**
 * The one place a Learning HUB instance answers
 * `GET /share/channels/<id>/manifest`.
 *
 * Both hosts (the headless server and the web app) call this, so the
 * authorization order, the ETag and the cache headers cannot drift between
 * them. Invite-only channels are authorized against the host's hashed
 * allowlist before any content or conditional handling happens.
 */
import { serveChannelManifest, type ManifestServeResult } from '@learning-hub/core'

import { getHostedChannel } from './repos/share-channel-host'
import { hasActiveInvite } from './repos/share-channel-invites'

export function serveHostedChannelManifest(input: {
  channelId: string
  token?: string | null
  ifNoneMatch?: string | null
}): ManifestServeResult {
  const channelId = input.channelId.trim()
  const manifest = channelId === '' ? undefined : getHostedChannel(channelId)
  return serveChannelManifest({
    manifest,
    token: input.token ?? null,
    isInviteAllowed: (token) => hasActiveInvite(channelId, token),
    ifNoneMatch: input.ifNoneMatch ?? null,
  })
}
