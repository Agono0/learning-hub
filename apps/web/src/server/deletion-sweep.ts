/**
 * The deletion sweep in the web app's Node process (spec 22.17, REL-1905).
 *
 * `next start` serves the settings screen and owns the database, so the deletion has to run there
 * too. Before this file the sweep existed only in `apps/server`, which meant a deployment that runs
 * the web app and not the headless server accepted deletion requests and never ran one: the same
 * broken promise as a registry that names tables that do not exist, in a different place.
 *
 * The order of operations is core's (`startDeletionSweepTimer`). This file supplies the database
 * runner and nothing else, and it deliberately does not call `setInterval` itself, so there is one
 * sweep and not two.
 *
 * The sender is `./push`, which is core's delivery loop with the `web-push` library call, so the
 * reminder and the confirmation reach a device that has enabled push. A device that has not enabled
 * it gets nothing, on any host: that is the stated edge, not a hidden one.
 */
import { deletionRemindersDue, runDueDeletions } from '@learning-hub/db/repos/account-deletion'
import { ownerHandle } from '@learning-hub/db/repos/plan-shares'
import type { DeletionNotice } from '@learning-hub/core/deletion/notify'
import { startDeletionSweepTimer } from '@learning-hub/core/deletion/sweep'
import type { RunSummary } from '@learning-hub/core/deletion/run'
import { createDeletionPushNotifier } from './push'

let running: ReturnType<typeof startDeletionSweepTimer> | null = null

export interface StartedSweep {
  /** False when a sweep was already running in this process, which is the idempotent case. */
  readonly started: boolean
  readonly stop: () => void
}

/** Start the sweep once per process. A second call returns the first one's handle. */
export function startDeletionSweep(
  opts: {
    intervalMs?: number
    notifier?: (notice: DeletionNotice) => Promise<unknown>
    run?: () => RunSummary
    dueReminders?: () => readonly { readonly scheduledFor: string }[]
  } = {},
): StartedSweep {
  if (running) return { started: false, stop: running.stop }
  const now = () => new Date().toISOString()
  running = startDeletionSweepTimer({
    intervalMs: opts.intervalMs,
    run: opts.run ?? (() => runDueDeletions({ now: now(), aliasFor: () => ownerHandle() })),
    dueReminders: opts.dueReminders ?? (() => deletionRemindersDue({ now: now() })),
    notifier: opts.notifier ?? createDeletionPushNotifier(),
  })
  return { started: true, stop: running.stop }
}

/** Whether this process is sweeping. Read by the wiring test, and by nothing else. */
export function deletionSweepRunning(): boolean {
  return running !== null
}

export function stopDeletionSweep(): void {
  running?.stop()
  running = null
}
