/**
 * Mail as a delivery channel for the deletion notices (spec 22.17, #3808).
 *
 * The copy, the "throw when nothing was delivered" rule and the notifier itself live in core
 * (`@learning-hub/core/deletion/mail`), so both hosts deliver the same two messages the same way and
 * a second copy of that rule cannot drift. What is left here is the one thing a host owns: the
 * provider adapter, built from this process's environment.
 *
 * The provider is still the owner's decision - domain, reputation, bounce handling, credentials - but
 * it is now configuration rather than a missing adapter: set `MAIL_API_URL`, `MAIL_API_KEY` and
 * `MAIL_FROM` and `realMailTransport` builds one. Unset, it answers null, the notifier throws "mail
 * is not configured", and the sweep puts the reminder claim back instead of spending it on a message
 * nobody received.
 */
import { createPinnedMailTransport } from '@learning-hub/core/node/mail-post'
import type { MailTransport } from '@learning-hub/core/deletion/mail'

export {
  createDeletionMailNotifier,
  type MailMessage as DeletionMailMessage,
  type MailTransport,
} from '@learning-hub/core/deletion/mail'

/**
 * The provider adapter for this process, or null when the environment configures none.
 *
 * A rejected message throws (`node/mail-post.ts`), which is the notifier's contract: a provider that
 * accepted the connection and refused the message is a delivery that did not happen.
 */
export function realMailTransport(
  env: Record<string, string | undefined>,
): MailTransport | null {
  return createPinnedMailTransport(env)
}
