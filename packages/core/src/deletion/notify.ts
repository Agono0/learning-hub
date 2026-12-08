/**
 * The messages a deletion sends, rendered here and delivered by a host (spec 22.17, REL-1903 rule 6
 * and REL-1905 rule 6).
 *
 * The copy is in core for the same reason the rest of the deletion decisions are: it is a promise
 * about what happened to someone's data, and the sentence that says it must not be written twice by
 * two hosts that disagree. A host supplies a `DeletionNotifier`; this module never imports a mail,
 * push or webhook library, so the copy can be tested without any of them.
 *
 * Every body says what was kept and what the device holds. A confirmation that reads as "everything
 * is gone" while the local copy remains is the same false promise as a registry that names tables
 * that do not exist, only quieter.
 */
import type { RunSummary } from './run'

export type DeletionNoticeKind = 'reminder' | 'completed' | 'failed' | 'paused'

export interface DeletionNotice {
  readonly kind: DeletionNoticeKind
  readonly title: string
  readonly body: string
  readonly url: string
  readonly tag: string
}

/**
 * One notice in, nothing promised out. A host may return a promise; a synchronous sender is fine.
 *
 * The contract is the one thing a notifier must get right: **throw when the notice did not reach
 * anyone**. Returning normally means delivered, because a reminder that was claimed and quietly
 * dropped is a reminder the person never gets, and the sweep only knows to put the claim back if the
 * sender says so. A sender that throws never stops a run; it only stops the claim from being spent.
 */
export type DeletionNotifier = (notice: DeletionNotice) => Promise<unknown> | unknown

/** Where every notice points: the screen that states the date and holds the cancel. */
export const DELETION_SETTINGS_PATH = '/settings/account-deletion'

/** One tag for the whole family, so a newer notice replaces an older one on the same device. */
const NOTICE_TAG = 'account-deletion'

/** Rule 6 of REL-1903: one reminder, three days before the date, and it says how to stop it. */
export function reminderNotice(input: { readonly scheduledFor: string }): DeletionNotice {
  return {
    kind: 'reminder',
    title: 'Your account is scheduled for deletion',
    body:
      `Deletion is scheduled for ${input.scheduledFor}. You can cancel until then. ` +
      'This is the one reminder you will get.',
    url: DELETION_SETTINGS_PATH,
    tag: NOTICE_TAG,
  }
}

/** REL-1905 rule 6: what the run deleted, and the one thing it did not touch. */
export function completedNotice(): DeletionNotice {
  return {
    kind: 'completed',
    title: 'Your account was deleted',
    body:
      'The data the server held for your account is deleted. The copy on this device is separate ' +
      'and is still there: clear it in settings if you want it gone too.',
    url: DELETION_SETTINGS_PATH,
    tag: NOTICE_TAG,
  }
}

/** REL-1905 rule 4: a failed run leaves the account intact, and the message says so. */
export function failedNotice(): DeletionNotice {
  return {
    kind: 'failed',
    title: 'Your deletion did not finish',
    body:
      'Your account is intact: nothing was deleted. The deletion will be tried again, and this ' +
      'screen shows its state.',
    url: DELETION_SETTINGS_PATH,
    tag: NOTICE_TAG,
  }
}

/** REL-1908: a pause holds the date, so the message names the hold and keeps the cancel open. */
export function pausedNotice(): DeletionNotice {
  return {
    kind: 'paused',
    title: 'Your deletion is paused',
    body:
      'Your account is intact and the deletion is on hold, because something you share with ' +
      'other people has to be handed over first. You can still cancel.',
    url: DELETION_SETTINGS_PATH,
    tag: NOTICE_TAG,
  }
}

/**
 * One notice per outcome class, never one per account: a run that deleted five accounts is one
 * message, because a device cannot tell which account it belongs to and five identical messages
 * would be five times the same news.
 */
export function deletionNotices(summary: RunSummary): readonly DeletionNotice[] {
  const notices: DeletionNotice[] = []
  if (summary.completed > 0) notices.push(completedNotice())
  if (summary.failed > 0) notices.push(failedNotice())
  if (summary.paused > 0) notices.push(pausedNotice())
  return notices
}

/**
 * Hand every notice to the notifier, counting what landed and what did not. A sender that throws is
 * a delivery failure, not a run failure: the deletion already happened, and a notice that failed to
 * send must not make the sweep look like it failed to delete.
 */
export async function notifyQuietly(
  notifier: DeletionNotifier | undefined,
  notices: readonly DeletionNotice[],
  log: (line: string) => void = (line) => console.log(line),
): Promise<{ readonly sent: number; readonly failed: number }> {
  if (!notifier || notices.length === 0) return { sent: 0, failed: 0 }
  let sent = 0
  let failed = 0
  for (const notice of notices) {
    try {
      await notifier(notice)
      sent += 1
    } catch (error) {
      failed += 1
      log(
        `[deletion] notice ${notice.kind} not delivered: ` +
          (error instanceof Error ? error.message : String(error)),
      )
    }
  }
  return { sent, failed }
}

/** Which channel carried a notice. */
export type DeletionChannel = 'push' | 'mail'

export interface DeletionChannels {
  /** A device's browser, over web-push. Omitted when the host has no VAPID pair. */
  readonly push?: DeletionNotifier
  /** The account's own address, over the host's provider adapter. */
  readonly mail?: DeletionNotifier
}

/**
 * One notifier over both channels, tried in one order: push first, mail second (#3808).
 *
 * Both hosts deliver the same two messages, so the order cannot live in one of them: a push that
 * delivered spends the claim and mail is not tried, which is what keeps a person with a device from
 * being mailed as well. When neither channel delivers, the throw names both reasons - that is the
 * sentence the sweep logs, and it is also what releases the reminder claim for the next hour.
 */
export function createDeletionNotifier(
  channels: DeletionChannels,
): (notice: DeletionNotice) => Promise<{ readonly channel: DeletionChannel }> {
  return async (notice) => {
    const failures: string[] = []
    for (const name of ['push', 'mail'] as const) {
      const sender = channels[name]
      if (!sender) {
        failures.push(`${name}: this host has no ${name} sender`)
        continue
      }
      try {
        await sender(notice)
        return { channel: name }
      } catch (error) {
        failures.push(`${name}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
    throw new Error(`no channel delivered the deletion notice (${failures.join('; ')})`)
  }
}
