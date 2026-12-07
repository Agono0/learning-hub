/**
 * Webhook management events on the workspace bus (WMG-002/003): rotation, disable, enable
 * and replay are facts a webhook or a rule can hear about. A delivery failure never fails
 * the management action: the action already committed and wrote its audit row.
 *
 * Two guards, and neither replaces the other: the delivery layer re-checks the endpoint URL
 * against the host policy before every send, and the send itself goes through the registered
 * address-pinned transport, so the socket opens only to an address that was resolved and checked.
 * With no transport registered the send is refused, never sent with the global `fetch`.
 */
import { publishEvent, type Sender } from '@learning-hub/db/webhook-delivery'
import { getPinnedSender } from '@/server/pinned-sender'

/** The sender `emitWebhookManageEvent` delivers through. Exported so tests can drive it directly. */
export const webhookManageEventSender: Sender = async (req) => {
  const started = Date.now()
  const send = getPinnedSender()
  if (!send) return { error: 'blocked', durationMs: Date.now() - started }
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

export type WebhookManageEvent =
  'webhook.secret.rotated' | 'webhook.disabled' | 'webhook.enabled' | 'webhook.delivery.replayed'

export async function emitWebhookManageEvent(
  type: WebhookManageEvent,
  workspaceId: string,
  data: Record<string, unknown>,
  ownHosts: string[],
): Promise<void> {
  try {
    await publishEvent({ workspaceId, type, data }, { send: webhookManageEventSender, ownHosts })
  } catch {
    // The event stream is best effort for the caller; the management action already committed.
  }
}
