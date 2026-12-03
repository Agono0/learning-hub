/**
 * Web-push delivery (headless server): sends reminder payloads to every
 * stored browser subscription via the `web-push` library.
 *
 * Configuration (env):
 * - `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` — a VAPID pair (generate once:
 *   `npx web-push generate-vapid-keys`). The public key is also what the web
 *   app's Settings panel reads from /api/push to subscribe browsers.
 * - `VAPID_SUBJECT` — optional contact (mailto: or https:), defaults to the
 *   Learning HUB project address.
 *
 * Delivery is best-effort: failures are logged, never thrown, and stale
 * (410 Gone) subscriptions are removed.
 */
import { sendNotification, setVapidDetails } from 'web-push'
import { deletePushSubscription, listPushSubscriptions } from '@learning-hub/db'
import {
  ENDPOINT_LOG_PREFIX,
  isPushConfigured as pushConfigured,
  shouldPruneSubscription,
  vapidSubject,
} from '@learning-hub/core/platform-server/push'

let configured = false

function ensureConfigured(): boolean {
  const publicKey = process.env.VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  // The rule is core's (platform-server/push); the two checks after it only narrow the types for
  // setVapidDetails. The subject default lives there too, so a missing VAPID_SUBJECT cannot mean
  // one address here and another in the digest.
  if (!pushConfigured(process.env) || !publicKey || !privateKey) return false
  if (!configured) {
    setVapidDetails(vapidSubject(process.env), publicKey, privateKey)
    configured = true
  }
  return true
}

/** Whether the VAPID pair is present — the same rule the send path uses, stated once in core. */
export function isPushConfigured(): boolean {
  return pushConfigured(process.env)
}

export interface PushPayload {
  title: string
  body: string
  url?: string
  tag?: string
}

/** Sends one payload to every subscription; prunes gone endpoints. */
export async function sendPushToAll(
  payload: PushPayload,
): Promise<{ sent: number; pruned: number }> {
  if (!ensureConfigured()) return { sent: 0, pruned: 0 }
  const subs = listPushSubscriptions()
  let sent = 0
  let pruned = 0
  for (const sub of subs) {
    try {
      await sendNotification(
        {
          endpoint: sub.endpoint,
          keys: sub.keys as { p256dh: string; auth: string },
        },
        JSON.stringify(payload),
      )
      sent++
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode
      if (shouldPruneSubscription(status)) {
        deletePushSubscription(sub.endpoint)
        pruned++
      } else {
        console.warn(
          `[push] delivery to ${sub.endpoint.slice(0, ENDPOINT_LOG_PREFIX)}… failed:`,
          (err as Error).message,
        )
      }
    }
  }
  return { sent, pruned }
}
