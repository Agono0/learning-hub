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
 * The sender is the web-push path the reminders already use (`./push`). This repo has no mail stack,
 * and this file does not add one: a host with VAPID keys configured delivers the copy, and a host
 * without them sends nothing, because `sendPushToAll` returns early.
 */
import {
  deletionRemindersDue,
  runDueDeletions,
  type DeletionRunSummary,
} from '@learning-hub/db/repos/account-deletion'
import { ownerHandle } from '@learning-hub/db/repos/plan-shares'
import type { DeletionNotice } from '@learning-hub/core/deletion/notify'
import { startDeletionSweepTimer } from '@learning-hub/core/deletion/sweep'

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
  // Loaded on first notice rather than at import: this module must be importable in a checkout
  // without the push dependency, and a sweep that has nothing to send must not load a sender.
  const notify =
    opts.notify ??
    (async (notice: DeletionNotice) => {
      const { sendPushToAll } = await import('./push')
      await sendPushToAll({
        title: notice.title,
        body: notice.body,
        url: notice.url,
        tag: notice.tag,
      })
    })
  const timer = startDeletionSweepTimer({
    intervalMs: opts.sweepMs,
    run: () => run({ now: now(), aliasFor: () => ownerHandle() }),
    dueReminders: () => reminders({ now: now() }),
    notifier: notify,
  })
  return { stop: timer.stop }
}
