/**
 * Mail delivery for the headless server's deletion notices (#3808, REL-1903 rule 6).
 *
 * The web host has had this leg since `apps/web/src/server/deletion-mail.ts` was written; the
 * headless server had only web-push, so an install that runs the server and no browser got no
 * reminder and no confirmation at all. The copy, the throw-on-nothing-delivered rule and the order
 * between the two channels are core's (`@learning-hub/core/deletion/mail`, `.../notify`), so both
 * hosts say the same thing in the same order.
 *
 * What this file supplies is the two things only the server owns: the provider adapter built from
 * this process's environment (`node/mail-post.ts`), and the address, which is the owner member's own
 * (`repos/owner-contact.ts`). Unconfigured is not an error to swallow: the notifier throws, the
 * sweep releases the reminder claim, and the next hour tries again.
 */
import { createDeletionMailNotifier, type MailTransport } from '@learning-hub/core/deletion/mail'
import type { DeletionNotice } from '@learning-hub/core/deletion/notify'
import { createPinnedMailTransport } from '@learning-hub/core/node/mail-post'
import { ownerMailAddress } from '@learning-hub/db/repos/owner-contact'

export interface ServerMailOptions {
  readonly env?: Record<string, string | undefined>
  /** Injected in tests, and by a host that has its own provider. */
  readonly transport?: MailTransport | null
  /** Where the notice goes. Defaults to the owner member's own address. */
  readonly address?: () => string | null
}

/** The deletion notice's mail leg for this host. */
export function createServerMailNotifier(
  opts: ServerMailOptions = {},
): (notice: DeletionNotice) => Promise<{ sent: number }> {
  const env = opts.env ?? process.env
  return createDeletionMailNotifier({
    transport: opts.transport ?? createPinnedMailTransport(env),
    address: opts.address ?? (() => ownerMailAddress()),
  })
}
