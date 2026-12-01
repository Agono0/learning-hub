/**
 * Site lifecycle events on the workspace bus, so a webhook or a rule can hear about a publish
 * (spec 14.6 WHK-003). A delivery failure never fails the publish: the site is already readable,
 * and the endpoint's own health records the failure.
 *
 * The sender is the runtime's `fetch`, pinned by `ownHosts` in the delivery layer, so a site event
 * can never be pointed back at our own API.
 */
import { publishEvent, type Sender } from '@learning-hub/db'

const send: Sender = async (req) => {
  const started = Date.now()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), req.timeoutMs)
  try {
    const res = await fetch(req.url, {
      method: 'POST',
      headers: req.headers,
      body: req.body,
      redirect: 'manual',
      signal: controller.signal,
    })
    return { status: res.status, durationMs: Date.now() - started }
  } catch (error) {
    return {
      error: error instanceof Error ? error.name : 'network',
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
    | 'site.pages.changed'
    | 'site.database.published'
    | 'site.database.unpublished'
    | 'site.asset.published'
    | 'site.asset.refused',
  workspaceId: string,
  data: Record<string, unknown>,
  ownHosts: string[],
): Promise<void> {
  try {
    await publishEvent({ workspaceId, type, data }, { send, ownHosts })
  } catch {
    // The event stream is best effort for the caller; the site action already committed.
  }
}
