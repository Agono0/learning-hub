/**
 * Site lifecycle events on the workspace bus, so a webhook or a rule can hear about a publish
 * (spec 14.6 WHK-003). A delivery failure never fails the publish: the site is already readable,
 * and the endpoint's own health records the failure.
 *
 * Two guards, in this order, and neither replaces the other:
 * - the delivery layer re-checks the endpoint URL with the host policy before every send, which is
 *   a cheap string refusal;
 * - the send itself goes through the registered address-pinned transport, so the socket opens only
 *   to an address that was resolved and checked. A hostname that answers with a private address is
 *   refused at connect time, which the string check cannot see.
 *
 * With no transport registered the send is refused, never sent with the global `fetch`.
 */
import { publishEvent, type Sender } from '@learning-hub/db/webhook-delivery'
import { getPinnedSender } from '@/server/pinned-sender'

/** The sender `emitSiteEvent` delivers through. Exported so tests can drive it directly. */
export const siteEventSender: Sender = async (req) => {
  const started = Date.now()
  const send = getPinnedSender()
  if (!send) {
    return { error: 'blocked', durationMs: Date.now() - started }
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), req.timeoutMs)
  try {
    const res = await send(req.url, {
      method: 'POST',
      headers: req.headers,
      body: req.body,
      redirect: 'manual',
      signal: controller.signal,
    })
    return { status: res.status, durationMs: Date.now() - started }
  } catch (error) {
    const name = error instanceof Error ? error.name : 'network'
    return {
      error: name === 'AddressRefusedError' ? 'blocked' : name,
      durationMs: Date.now() - started,
    }
  } finally {
    clearTimeout(timer)
  }
}

export async function emitSiteEvent(
  type:
    | 'site.published'
    | 'site.unpublished'
    | 'site.link.rotated'
    | 'site.mode.changed'
    | 'site.pages.changed'
    | 'site.index.rebuilt'
    | 'site.database.published'
    | 'site.database.unpublished'
    | 'site.asset.published'
    | 'site.asset.refused'
    | 'site.nav.changed'
    | 'site.redirect.created',
  workspaceId: string,
  data: Record<string, unknown>,
  ownHosts: string[],
): Promise<void> {
  try {
    await publishEvent({ workspaceId, type, data }, { send: siteEventSender, ownHosts })
  } catch {
    // The event stream is best effort for the caller; the site action already committed.
  }
}
