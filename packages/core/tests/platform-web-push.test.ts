import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_VAPID_SUBJECT,
  isPushConfigured,
  shouldRemoveSubscription,
  throwsOnDeliveryFailure,
  vapidSubject,
} from '../src/platform-web-push'
import * as serverPush from '../src/platform-server/push'

const pushSource = readFileSync(
  new URL('../../../apps/server/src/push.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1027 web-push delivery', () => {
  it('acceptance 3: both keys are required', () => {
    expect(isPushConfigured({})).toBe(false)
    expect(isPushConfigured({ VAPID_PUBLIC_KEY: 'pub' })).toBe(false)
    expect(isPushConfigured({ VAPID_PRIVATE_KEY: 'priv' })).toBe(false)
    expect(isPushConfigured({ VAPID_PUBLIC_KEY: 'pub', VAPID_PRIVATE_KEY: 'priv' })).toBe(true)
  })

  it('rule 1: the subject defaults to the project address', () => {
    expect(vapidSubject({})).toBe(DEFAULT_VAPID_SUBJECT)
    expect(vapidSubject({ VAPID_SUBJECT: 'mailto:ops@example.com' })).toBe('mailto:ops@example.com')
    // The app no longer carries the default itself: it asks core, and core's default is this one.
    expect(serverPush.DEFAULT_VAPID_SUBJECT).toBe(DEFAULT_VAPID_SUBJECT)
    expect(pushSource).toContain('vapidSubject(process.env)')
    expect(pushSource).not.toContain(DEFAULT_VAPID_SUBJECT)
  })

  it('acceptance 1: a gone subscription is removed, others are kept', () => {
    expect(shouldRemoveSubscription(410)).toBe(true)
    expect(shouldRemoveSubscription(404)).toBe(true)
    expect(shouldRemoveSubscription(201)).toBe(false)
    expect(shouldRemoveSubscription(500)).toBe(false)
    // The app prunes through core's rule, and that rule agrees with this module's on every status.
    for (const status of [200, 201, 404, 410, 429, 500]) {
      expect(serverPush.shouldPruneSubscription(status)).toBe(shouldRemoveSubscription(status))
    }
    // The classification moved into core's `deliverPush` when the loop was shared with the web
    // host; the app must delegate to it rather than carry its own copy of the rule.
    expect(pushSource).toContain('deliverPush(')
    expect(pushSource).not.toContain('shouldPruneSubscription')
  })

  it('acceptance 2: delivery failures never throw', () => {
    expect(throwsOnDeliveryFailure()).toBe(false)
    expect(pushSource).toContain('deletePushSubscription')
    expect(pushSource).toContain('listPushSubscriptions')
  })
})
