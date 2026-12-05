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
 * The web host has no sender dependency, so no notifier is passed: the copy is rendered in core and
 * the call site exists, but nothing is delivered from this process. That is stated in the PR rather
 * than papered over with a second mail stack.
 */
import { deletionRemindersDue, ownerHandle, runDueDeletions } from '@learning-hub/db'
import { startDeletionSweepTimer } from '@learning-hub/core/deletion/sweep'

let running: ReturnType<typeof startDeletionSweepTimer> | null = null

export interface StartedSweep {
  /** False when a sweep was already running in this process, which is the idempotent case. */
  readonly started: boolean
  readonly stop: () => void
}

/** Start the sweep once per process. A second call returns the first one's handle. */
export function startDeletionSweep(opts: { intervalMs?: number } = {}): StartedSweep {
  if (running) return { started: false, stop: running.stop }
  const now = () => new Date().toISOString()
  running = startDeletionSweepTimer({
    intervalMs: opts.intervalMs,
    run: () => runDueDeletions({ now: now(), aliasFor: () => ownerHandle() }),
    dueReminders: () => deletionRemindersDue({ now: now() }),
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
