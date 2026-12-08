/**
 * Mail as the second delivery channel for the deletion notices (#3808, REL-1903 rule 6).
 *
 * The reminder and the confirmation are promised to a person who may never have enabled push. The
 * sender lives here, next to the copy, because both hosts deliver the same two messages and two
 * copies of the rule is how one host spends a reminder claim on a message nobody received.
 *
 * The contract is the notifier's own (`./notify`): **throw when the notice did not reach anyone**.
 * That is the sweep's signal to put the reminder claim back for the next hour, so every path that
 * cannot deliver - no transport, no address, a transport that throws - throws here too.
 *
 * The provider itself is not here. `node/mail-post.ts` builds an adapter from the environment, and
 * this module never imports it, so the copy and the rule can be tested without a network or a Node
 * builtin in the bundle.
 */
import type { DeletionNotice } from './notify'

export interface MailMessage {
  readonly to: string
  readonly subject: string
  readonly text: string
}

/** What a provider adapter has to do: one message in, throw when it was not accepted. */
export interface MailTransport {
  send(message: MailMessage): Promise<unknown> | unknown
}

export interface DeletionMailNotifierOptions {
  /** The provider adapter. Null means this host has no provider configured. */
  readonly transport?: MailTransport | null
  /** Where the notice goes: the account's own address, or null when the account has none. */
  readonly address?: () => string | null
}

/**
 * A notifier the deletion sweep can hand a notice to, over mail.
 *
 * Throws when there is no transport, when there is no address, and when the transport throws: each
 * of those is "nothing was delivered", which is what the sweep needs to hear so the reminder claim
 * goes back instead of being spent.
 */
export function createDeletionMailNotifier(
  opts: DeletionMailNotifierOptions = {},
): (notice: DeletionNotice) => Promise<{ readonly sent: number }> {
  return async (notice) => {
    const transport = opts.transport ?? null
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
