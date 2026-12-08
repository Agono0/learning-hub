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
import { deletePushSubscription, listPushSubscriptions } from '@learning-hub/db/repos/reminders'
import {
  deliverPush,
  isPushConfigured as pushConfigured,
  vapidSubject,
} from '@learning-hub/core/platform-server/push'
import type { DeletionNotice } from '@learning-hub/core/deletion/notify'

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
  // The loop and the rules are core's; this host supplies the library call and the storage writes.
  return deliverPush({
    subscriptions: listPushSubscriptions(),
    payload,
    send: (subscription, body) =>
      sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: subscription.keys as { p256dh: string; auth: string },
        },
        body,
      ),
    prune: (endpoint) => {
      deletePushSubscription(endpoint)
    },
  })
}

/**
 * A notifier the deletion sweep can hand a notice to (#3808): it throws when nothing was delivered.
 *
 * Returning normally means at least one device received the notice, which is the sweep's signal to
 * spend the reminder claim. A host with no VAPID pair, and a host whose every subscription is gone,
 * both throw, so the claim goes back and the next sweep tries again instead of the one reminder the
 * person was promised disappearing into a send that never happened.
 */
export function createDeletionPushNotifier(
  opts: {
    env?: Record<string, string | undefined>
    send?: (payload: PushPayload) => Promise<{ sent: number; pruned: number }>
  } = {},
): (notice: DeletionNotice) => Promise<{ sent: number }> {
  const env = opts.env ?? process.env
  return async (notice) => {
    if (!pushConfigured(env)) throw new Error('push is not configured on this host: no VAPID pair')
    const send = opts.send ?? sendPushToAll
    const result = await send({
      title: notice.title,
      body: notice.body,
      ...(notice.url === undefined ? {} : { url: notice.url }),
      ...(notice.tag === undefined ? {} : { tag: notice.tag }),
    })
    if (result.sent === 0) {
      throw new Error(
        result.pruned > 0
          ? 'every stored push subscription is gone'
          : 'no push subscription accepted the notice',
      )
    }
    return { sent: result.sent }
  }
}
