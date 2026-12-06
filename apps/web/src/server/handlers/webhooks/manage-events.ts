/**
 * Webhook management events on the workspace bus (WMG-002/003): rotation, disable, enable
 * and replay are facts a webhook or a rule can hear about. A delivery failure never fails
 * the management action: the action already committed and wrote its audit row.
 *
 * The sender is the runtime's `fetch`, pinned by `ownHosts` in the delivery layer, so a
 * management event can never be pointed back at our own API.
 */
import { publishEvent, type Sender } from '@learning-hub/db/webhook-delivery'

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

export type WebhookManageEvent =
  'webhook.secret.rotated' | 'webhook.disabled' | 'webhook.enabled' | 'webhook.delivery.replayed'

export async function emitWebhookManageEvent(
  type: WebhookManageEvent,
  workspaceId: string,
  data: Record<string, unknown>,
  ownHosts: string[],
): Promise<void> {
  try {
    await publishEvent({ workspaceId, type, data }, { send, ownHosts })
  } catch {
    // The event stream is best effort for the caller; the management action already committed.
  }
}
