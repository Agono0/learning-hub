import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_VAPID_SUBJECT,
  isPushConfigured,
  shouldRemoveSubscription,
  throwsOnDeliveryFailure,
  vapidSubject,
} from '../src/platform-web-push'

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
    expect(pushSource).toContain(DEFAULT_VAPID_SUBJECT)
  })

  it('acceptance 1: a gone subscription is removed, others are kept', () => {
    expect(shouldRemoveSubscription(410)).toBe(true)
    expect(shouldRemoveSubscription(404)).toBe(true)
    expect(shouldRemoveSubscription(201)).toBe(false)
    expect(shouldRemoveSubscription(500)).toBe(false)
    expect(pushSource).toContain('status === 404 || status === 410')
  })

  it('acceptance 2: delivery failures never throw', () => {
    expect(throwsOnDeliveryFailure()).toBe(false)
    expect(pushSource).toContain('deletePushSubscription')
    expect(pushSource).toContain('listPushSubscriptions')
  })
})
