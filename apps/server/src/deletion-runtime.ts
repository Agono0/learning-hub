/**
 * Learning HUB server: the account deletion sweep (spec 22.17, REL-1905).
 *
 * A deletion runs at its scheduled date, not when someone opens a screen, so the host that owns the
 * database sweeps for due requests. The order of operations is core's (`startDeletionSweepTimer`):
 * due reminders, then the run, then one notice per outcome class. This file supplies only what the
 * server owns, which is the database runner and the sender, so the web app's process cannot drift
 * into a slightly different sweep.
 *
 * `runDueDeletions` does the work: one transaction per account, a failure charged to that account
 * alone, a paused account skipped (REL-1908), and one run record with counts and no identifier.
 *
 * The sweep is hourly and does nothing when no request is due: the query is one indexed read on
 * `deletion_requests(state, scheduled_for)`. It is separate from the automation sweep because a
 * deletion must not depend on automations being wired, and because the two have nothing to say to
 * each other.
 *
 * The sender is the two channels core orders for every host (`createDeletionNotifier`): web-push to
 * every stored browser subscription first, then mail to the owner's own address (#3808). A host with
 * no VAPID pair and no provider configured delivers nothing and says so, which is what puts the
 * reminder claim back for the next sweep instead of spending it.
 */
import {
  deletionRemindersDue,
  runDueDeletions,
  type DeletionRunSummary,
} from '@learning-hub/db/repos/account-deletion'
import { ownerHandle } from '@learning-hub/db/repos/plan-shares'
import type { DeletionChannel, DeletionNotice } from '@learning-hub/core/deletion/notify'
import { startDeletionSweepTimer } from '@learning-hub/core/deletion/sweep'

/**
 * The sweep's notifier, built on the first notice rather than at import.
 *
 * This module has to stay importable in a checkout without the push dependency, and a sweep with
 * nothing to send must not load a sender at all, so both channels and the chain between them are
 * resolved the first time there is a notice to deliver.
 */
function lazyDeletionNotifier(): (notice: DeletionNotice) => Promise<{ channel: DeletionChannel }> {
  let chain: ((notice: DeletionNotice) => Promise<{ channel: DeletionChannel }>) | null = null
  return async (notice) => {
    if (!chain) {
      const [{ createDeletionNotifier }, { createDeletionPushNotifier }, { createServerMailNotifier }] =
        await Promise.all([
          import('@learning-hub/core/deletion/notify'),
          import('./push'),
          import('./mail'),
        ])
      chain = createDeletionNotifier({
        push: createDeletionPushNotifier(),
        mail: createServerMailNotifier(),
      })
    }
    return chain(notice)
  }
}

export interface DeletionRuntime {
  stop: () => void
}

/** Wire the sweep. Returns a handle to stop it (tests, shutdown). */
export function setupDeletionRuns(
  opts: {
    sweepMs?: number
    now?: () => string
    run?: (input: { now: string; aliasFor?: (accountId: string) => string }) => DeletionRunSummary
    reminders?: (input: {
      now: string
    }) => readonly { readonly id: string; readonly scheduledFor: string }[]
    notify?: (notice: DeletionNotice) => Promise<unknown>
  } = {},
): DeletionRuntime {
  const now = opts.now ?? (() => new Date().toISOString())
  const run = opts.run ?? runDueDeletions
  const reminders = opts.reminders ?? deletionRemindersDue
  const notify = opts.notify ?? lazyDeletionNotifier()
  const timer = startDeletionSweepTimer({
    intervalMs: opts.sweepMs,
    run: () => run({ now: now(), aliasFor: () => ownerHandle() }),
    dueReminders: () => reminders({ now: now() }),
    notifier: notify,
  })
  return { stop: timer.stop }
}
