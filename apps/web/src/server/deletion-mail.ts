/**
 * Mail as a delivery channel for the deletion notices (spec 22.17, #3808).
 *
 * The repo has no mail transport: no provider library in any package.json, no sender in the tree, and
 * the reminder and confirmation reach a person only through web-push. Somebody who schedules deletion
 * and never enabled push therefore gets neither the reminder three days before nor the confirmation
 * afterwards - the policy promises a message and nothing sends it.
 *
 * This file is the seam, not the provider. It is `createDeletionPushNotifier`'s twin: one notice in,
 * and **throw when the notice did not reach anyone**, which is the sweep's signal to put the reminder
 * claim back for the next hour. A sender that returns quietly on a failed send would spend the claim
 * on a message nobody received.
 *
 * The provider is deliberately absent and is the owner's decision (domain, reputation, bounce
 * handling, credentials). `realMailTransport` answers null on every host until an adapter is written,
 * so the notifier throws "mail is not configured" and the claim is released rather than a message
 * being reported as sent. **Nothing is delivered by this file until a provider is configured**, and it
 * is registered nowhere a runtime reads as enabled.
 */

export interface DeletionMailMessage {
  readonly to: string
  readonly subject: string
  readonly text: string
}

/** What a provider adapter has to do: one message in, throw when it was not accepted. */
export interface MailTransport {
  send(message: DeletionMailMessage): Promise<unknown> | unknown
}

/**
 * The provider adapter, once somebody chooses one.
 *
 * No provider library exists in this tree, so there is nothing to construct here and this returns
 * null on every host. A provider lands as its own change: an adapter behind this interface, its
 * credentials in the environment, and its own test that a rejected send throws.
 */
export function realMailTransport(_env: Record<string, string | undefined>): MailTransport | null {
  return null
}

export interface DeletionMailNotifierOptions {
  /** Injected in tests and by a host that has its own sender. */
  readonly transport?: MailTransport | null
  readonly env?: Record<string, string | undefined>
  /** Where the notice goes. The account's own address; null when the account has none. */
  readonly address?: () => string | null
}

/**
 * A notifier the deletion sweep can hand a notice to, over mail.
 *
 * Throws when there is no provider, when there is no address, and when the transport throws: each of
 * those is "nothing was delivered", which is what the sweep needs to hear so the reminder claim goes
 * back instead of being spent.
 */
export function createDeletionMailNotifier(
  opts: DeletionMailNotifierOptions = {},
): (notice: { readonly title: string; readonly body: string; readonly url: string }) => Promise<{
  sent: number
}> {
  return async (notice) => {
    const env = opts.env ?? process.env
    const transport = opts.transport ?? realMailTransport(env)
    if (!transport) throw new Error('mail is not configured on this host: no provider adapter')
    const to = opts.address?.() ?? null
    if (!to) throw new Error('no address to send the deletion notice to')
    await transport.send({
      to,
      subject: notice.title,
      // The notice's own words, and the one link it carries. The body is the promise; it is not
      // rewritten here, because a second copy of that sentence is a second promise.
      text: `${notice.body}\n\n${notice.url}`,
    })
    return { sent: 1 }
  }
}
