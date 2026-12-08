/**
 * Mail as the second delivery channel for the deletion notices (#3808).
 *
 * The question each case answers is the sweep's own: did this notifier say "delivered" only when
 * something was delivered? A sender that returns quietly on a failed send spends the one reminder the
 * person was promised, so the throw is the contract, not the message.
 *
 * The provider is configuration, not a dependency: the adapter is built from `MAIL_API_URL`,
 * `MAIL_API_KEY` and `MAIL_FROM` (`@learning-hub/core/node/mail-post`), so an install that sets
 * none of them has no transport and "no provider" is a case rather than an accident.
 */
import { describe, expect, it, vi } from 'vitest'
import { createDeletionMailNotifier, realMailTransport } from '../src/server/deletion-mail'
import { createDeletionNotifier } from '../src/server/deletion-sweep'

const NOTICE = {
  kind: 'reminder' as const,
  title: 'Your account is scheduled for deletion',
  body: 'Deletion is scheduled for 2026-12-20. You can cancel until then.',
  url: '/settings/account-deletion',
  tag: 'account-deletion',
}

describe('createDeletionMailNotifier', () => {
  it('throws when no provider is configured, so the reminder claim goes back', async () => {
    const notifier = createDeletionMailNotifier({
      transport: null,
      address: () => 'owner@example.test',
    })
    await expect(notifier(NOTICE)).rejects.toThrow(/mail is not configured/)
  })

  it('builds no adapter until the environment configures one, and one when it does', () => {
    expect(realMailTransport({})).toBeNull()
    expect(realMailTransport({ RESEND_API_KEY: 'x', POSTMARK_TOKEN: 'y' })).toBeNull()
    expect(
      realMailTransport({
        MAIL_API_URL: 'https://mail.example.test/send',
        MAIL_API_KEY: 'key',
        MAIL_FROM: 'hub@example.test',
      }),
    ).not.toBeNull()
  })

  it('throws when there is no address, rather than sending to nobody', async () => {
    const send = vi.fn()
    const notifier = createDeletionMailNotifier({ transport: { send }, address: () => null })
    await expect(notifier(NOTICE)).rejects.toThrow(/no address/)
    expect(send).not.toHaveBeenCalled()
  })

  it('sends the notice\'s own words and its link, and reports one message', async () => {
    const send = vi.fn()
    const notifier = createDeletionMailNotifier({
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

  it('throws when the transport refuses the message', async () => {
    const notifier = createDeletionMailNotifier({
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

describe('createDeletionNotifier', () => {
  it('spends the claim on push and does not also mail', async () => {
    const push = vi.fn().mockResolvedValue({ sent: 1 })
    const mail = vi.fn()
    const notifier = createDeletionNotifier({ push, mail })
    await expect(notifier(NOTICE)).resolves.toEqual({ channel: 'push' })
    expect(mail).not.toHaveBeenCalled()
  })

  it('falls back to mail when push delivered nothing', async () => {
    const push = vi.fn().mockRejectedValue(new Error('no push subscription accepted the notice'))
    const mail = vi.fn().mockResolvedValue({ sent: 1 })
    const notifier = createDeletionNotifier({ push, mail })
    await expect(notifier(NOTICE)).resolves.toEqual({ channel: 'mail' })
    expect(mail).toHaveBeenCalledTimes(1)
  })

  it('throws, naming both channels, only when neither delivered', async () => {
    const push = vi.fn().mockRejectedValue(new Error('no push subscription accepted the notice'))
    const mail = vi.fn().mockRejectedValue(new Error('mail is not configured on this host'))
    const notifier = createDeletionNotifier({ push, mail })
    await expect(notifier(NOTICE)).rejects.toThrow(/no channel delivered/)
    await expect(notifier(NOTICE)).rejects.toThrow(/push: .*no push subscription.*mail: .*not configured/)
  })
})
