/**
 * Web-push delivery in the web app's Node process (spec 22.17, REL-1903 rule 6 and REL-1905 rule 6).
 *
 * A deletion that runs and never tells anyone is half a promise: the request screen says the date,
 * and the reminder and the confirmation have to arrive somewhere. This host serves the settings
 * screen, so it is the host that has to send them.
 *
 * Nothing here is a second sender. The rules (`isPushConfigured`, `vapidSubject`,
 * `shouldPruneSubscription`, the payload shape) and the delivery loop (`deliverPush`) are core's, and
 * the storage read and write are `@learning-hub/db`'s. This file supplies the library call and the
 * lazy import, so the client bundle never sees `web-push` and a build without VAPID keys sends
 * nothing instead of failing.
 *
 * A person who has not enabled push notifications in Settings gets nothing from any host. That is
 * stated in the PR and in the spec baseline, because it is a real edge and not a detail.
 */
import { deletePushSubscription, listPushSubscriptions } from '@learning-hub/db/repos/reminders'
import {
  deliverPush,
  isPushConfigured,
  vapidSubject,
  type PushResult,
  type PushSubscriptionLike,
} from '@learning-hub/core/platform-server/push'
import type { DeletionNotice } from '@learning-hub/core/deletion/notify'

/** The parts a test replaces: the library call, the storage read and the storage write. */
export interface PushTransport {
  readonly subscriptions: () => readonly PushSubscriptionLike[]
  readonly send: (subscription: PushSubscriptionLike, body: string) => Promise<unknown>
  readonly prune: (endpoint: string) => void
}

/** The real transport, or null when this process has no VAPID pair to sign with. */
async function realTransport(
  env: Record<string, string | undefined>,
): Promise<PushTransport | null> {
  const publicKey = env.VAPID_PUBLIC_KEY
  const privateKey = env.VAPID_PRIVATE_KEY
  if (!isPushConfigured(env) || !publicKey || !privateKey) return null
  const webpush = await import('web-push')
  webpush.setVapidDetails(vapidSubject(env), publicKey, privateKey)
  return {
    subscriptions: () => listPushSubscriptions(),
    send: (subscription, body) =>
      webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: subscription.keys as { p256dh: string; auth: string },
        },
        body,
      ),
    prune: (endpoint) => {
      deletePushSubscription(endpoint)
    },
  }
}

/**
 * A notifier the deletion sweep can hand a notice to. It throws when nothing was delivered, which is
 * the sweep's signal to put the reminder claim back and try again next hour; returning normally means
 * at least one device received it.
 */
export function createDeletionPushNotifier(
  opts: { transport?: PushTransport; env?: Record<string, string | undefined> } = {},
): (notice: DeletionNotice) => Promise<PushResult> {
  const env = opts.env ?? process.env
  return async (notice) => {
    const transport = opts.transport ?? (await realTransport(env))
    // A host with no VAPID pair cannot deliver, and saying so is what puts the reminder claim back
    // for the next sweep instead of spending it on a send that never happened.
    if (!transport) throw new Error('push is not configured on this host: no VAPID pair')
    const result = await deliverPush({
      subscriptions: transport.subscriptions(),
      payload: { title: notice.title, body: notice.body, url: notice.url, tag: notice.tag },
      send: transport.send,
      prune: transport.prune,
    })
    if (result.sent === 0) {
      throw new Error(
        result.pruned > 0
          ? 'every stored push subscription is gone'
          : 'no push subscription accepted the notice',
      )
    }
    return result
  }
}
