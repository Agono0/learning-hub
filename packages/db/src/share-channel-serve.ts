/**
 * The one place a Learning HUB instance answers
 * `GET /share/channels/<id>/manifest`.
 *
 * Both hosts (the headless server and the web app) call this, so the
 * authorization order, the ETag and the cache headers cannot drift between
 * them. Invite-only channels are authorized against the host's hashed
 * allowlist before any content or conditional handling happens.
 */
import {
  serveChannelManifest,
  type ManifestServeResult,
} from '@learning-hub/core/share-channels/serve'

import { isChannelClosed } from '@learning-hub/core/share-channels/close'
import { recordHostSubscriber } from './repos/share-channel-audience'
import { getHostedChannel } from './repos/share-channel-host'
import { hasActiveInvite } from './repos/share-channel-invites'

export function serveHostedChannelManifest(input: {
  channelId: string
  token?: string | null
  ifNoneMatch?: string | null
  /** Opaque subscriber id, if the caller presented one (spec 10.109 WDN-002). */
  subscriberId?: string | null
}): ManifestServeResult {
  const channelId = input.channelId.trim()
  const manifest = channelId === '' ? undefined : getHostedChannel(channelId)
  // Reach is recorded for a live channel only: a closed one reaches nobody new,
  // and counting fetches of a dead link would inflate the number the publisher
  // was shown. The id is opaque; nothing here can name a person.
  if (manifest && !isChannelClosed(manifest) && input.subscriberId) {
    recordHostSubscriber(channelId, input.subscriberId)
  }
  return serveChannelManifest({
    manifest,
    token: input.token ?? null,
    isInviteAllowed: (token) => hasActiveInvite(channelId, token),
    ifNoneMatch: input.ifNoneMatch ?? null,
  })
}
