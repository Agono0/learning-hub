/**
 * One notifier over both channels, in one order (#3808).
 *
 * The sweep spends the one reminder it promised when a notifier returns without throwing, so the only
 * question each case asks is: did this say "delivered" only when something was delivered? Push first
 * because a device is closer than an inbox, mail second because a person may never have enabled push,
 * and a throw that names both when neither worked - that throw is what releases the claim.
 */
import { describe, expect, it, vi } from 'vitest'
import { createDeletionNotifier, reminderNotice } from '../src/deletion/notify'

const NOTICE = reminderNotice({ scheduledFor: '2026-12-20T00:00:00.000Z' })

describe('the deletion notifier', () => {
  it('stops at push when a device took the notice, and does not also mail it', async () => {
    const push = vi.fn(async () => ({ sent: 1 }))
    const mail = vi.fn(async () => ({ sent: 1 }))
    await expect(createDeletionNotifier({ push, mail })(NOTICE)).resolves.toEqual({
      channel: 'push',
    })
    expect(mail).not.toHaveBeenCalled()
  })

  it('falls back to mail when push delivered nothing', async () => {
    const push = vi.fn(async () => {
      throw new Error('no push subscription accepted the notice')
    })
    const mail = vi.fn(async () => ({ sent: 1 }))
    await expect(createDeletionNotifier({ push, mail })(NOTICE)).resolves.toEqual({
      channel: 'mail',
    })
    expect(push).toHaveBeenCalledWith(NOTICE)
    expect(mail).toHaveBeenCalledWith(NOTICE)
  })

  it('throws, naming both channels, when neither delivered', async () => {
    const notifier = createDeletionNotifier({
      push: () => {
        throw new Error('push is not configured on this host: no VAPID pair')
      },
      mail: () => {
        throw new Error('mail is not configured on this host: no provider adapter')
      },
    })
    await expect(notifier(NOTICE)).rejects.toThrow(
      /no channel delivered the deletion notice \(push: push is not configured on this host: no VAPID pair; mail: mail is not configured on this host: no provider adapter\)/,
    )
  })

  it('treats a channel the host does not have as one that did not deliver', async () => {
    const notifier = createDeletionNotifier({})
    await expect(notifier(NOTICE)).rejects.toThrow(/push: this host has no push sender/)
    await expect(notifier(NOTICE)).rejects.toThrow(/mail: this host has no mail sender/)
  })
})
