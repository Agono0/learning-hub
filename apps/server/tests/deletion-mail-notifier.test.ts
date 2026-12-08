/**
 * The headless server's two delivery legs for the deletion notices (#3808).
 *
 * The server had only web-push, so an install that runs the server and no browser got neither the
 * reminder three days before nor the confirmation afterwards. Each case asks the sweep's question:
 * does this say "delivered" only when something was delivered, and throw when nothing was? A quiet
 * return on a send that never happened spends the one reminder the person was promised.
 */
import { describe, expect, it, vi } from 'vitest'
import { reminderNotice } from '@learning-hub/core/deletion/notify'
import { createServerMailNotifier } from '../src/mail'
import { createDeletionPushNotifier } from '../src/push'

const NOTICE = reminderNotice({ scheduledFor: '2026-12-20T00:00:00.000Z' })
const VAPID = { VAPID_PUBLIC_KEY: 'public', VAPID_PRIVATE_KEY: 'private' }

describe('the server mail leg', () => {
  it('throws when the host configures no provider, so the claim goes back', async () => {
    const notifier = createServerMailNotifier({ env: {}, address: () => 'owner@example.test' })
    await expect(notifier(NOTICE)).rejects.toThrow(/mail is not configured/)
  })

  it('throws when the owner has no address, rather than sending to nobody', async () => {
    const send = vi.fn()
    const notifier = createServerMailNotifier({ env: {}, transport: { send }, address: () => null })
    await expect(notifier(NOTICE)).rejects.toThrow(/no address/)
    expect(send).not.toHaveBeenCalled()
  })

  it("sends the notice's own words and its link to the owner", async () => {
    const send = vi.fn()
    const notifier = createServerMailNotifier({
      env: {},
      transport: { send },
      address: () => 'owner@example.test',
    })
    await expect(notifier(NOTICE)).resolves.toEqual({ sent: 1 })
    expect(send).toHaveBeenCalledWith({
      to: 'owner@example.test',
      subject: NOTICE.title,
      text: `${NOTICE.body}\n\n${NOTICE.url}`,
    })
  })

  it('reports a provider that refuses the message as a failure to deliver', async () => {
    const notifier = createServerMailNotifier({
      env: {},
      transport: {
        send: () => {
          throw new Error('rejected by provider')
        },
      },
      address: () => 'owner@example.test',
    })
    await expect(notifier(NOTICE)).rejects.toThrow(/rejected by provider/)
  })
})

describe('the server push leg', () => {
  it('throws when the host has no VAPID pair', async () => {
    await expect(createDeletionPushNotifier({ env: {} })(NOTICE)).rejects.toThrow(/VAPID/)
  })

  it('throws when no stored subscription accepted the notice', async () => {
    const notifier = createDeletionPushNotifier({
      env: VAPID,
      send: async () => ({ sent: 0, pruned: 0 }),
    })
    await expect(notifier(NOTICE)).rejects.toThrow(/no push subscription accepted the notice/)
  })

  it('says which way it failed when every subscription is gone', async () => {
    const notifier = createDeletionPushNotifier({
      env: VAPID,
      send: async () => ({ sent: 0, pruned: 3 }),
    })
    await expect(notifier(NOTICE)).rejects.toThrow(/every stored push subscription is gone/)
  })

  it('reports delivery when a device took it', async () => {
    const notifier = createDeletionPushNotifier({
      env: VAPID,
      send: async () => ({ sent: 2, pruned: 1 }),
    })
    await expect(notifier(NOTICE)).resolves.toEqual({ sent: 2 })
  })
})
