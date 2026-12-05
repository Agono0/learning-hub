/**
 * GET /share/channels/<channelId>/manifest, the public read side of a hosted
 * channel.
 *
 * This is the path `HttpChannelTransport` fetches (transport.ts), so a
 * Learning HUB instance is a real channel host: subscribers record this
 * origin as their `hostBaseUrl` and updates propagate from here.
 *
 * Authorization, ETag and cache headers all come from the one shared
 * `serveHostedChannelManifest` used by the headless server too. Invite-only
 * channels are checked against the host's hashed allowlist before anything
 * else, answer 404 to anyone without a live invite, and are never cached.
 * The token is read from the `x-lh-invite-token` header only, never from a
 * query string, and is never echoed back.
 */
import { serveHostedChannelManifest } from '@learning-hub/db/share-channel-serve'

export function GET(req: Request, channelId: string): Response {
  const result = serveHostedChannelManifest({
    channelId,
    token: req.headers.get('x-lh-invite-token'),
    subscriberId: req.headers.get('x-lh-subscriber'),
    ifNoneMatch: req.headers.get('if-none-match'),
  })
  return new Response(result.status === 304 ? null : result.body, {
    status: result.status,
    headers: result.headers,
  })
}
