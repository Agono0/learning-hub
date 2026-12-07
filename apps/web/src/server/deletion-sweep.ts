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
 * reminder and the confirmation reach a device that has enabled push. `./deletion-mail` is the second
 * channel: a seam with no provider behind it yet (#3808), so it throws "mail is not configured" and
 * the reminder claim goes back rather than being spent. `createDeletionNotifier` tries push first and
 * mail second, and throws only when neither delivered - which is the honest answer for a person who
 * has not enabled push and has no address on file: nothing reached them.
 */
import { deletionRemindersDue, runDueDeletions } from '@learning-hub/db/repos/account-deletion'
import { ownerHandle } from '@learning-hub/db/repos/plan-shares'
import type { DeletionNotice } from '@learning-hub/core/deletion/notify'
import { startDeletionSweepTimer } from '@learning-hub/core/deletion/sweep'
import type { RunSummary } from '@learning-hub/core/deletion/run'
import { createDeletionPushNotifier } from './push'
import { createDeletionMailNotifier } from './deletion-mail'

/**
 * One notifier for the sweep, over both channels: push first, mail second.
 *
 * The contract is core's: return when the notice reached someone, throw when it reached nobody. A push
 * that delivered spends the claim and mail is not tried, so a person with a device is not also mailed.
 * When both fail the throw names both reasons, which is what the sweep logs and what releases the
 * reminder claim for the next hour.
 */
export function createDeletionNotifier(
  opts: {
    push?: (notice: DeletionNotice) => Promise<unknown>
    mail?: (notice: DeletionNotice) => Promise<unknown>
  } = {},
): (notice: DeletionNotice) => Promise<{ channel: 'push' | 'mail' }> {
  const push = opts.push ?? createDeletionPushNotifier()
  const mail = opts.mail ?? createDeletionMailNotifier()
  return async (notice) => {
    const failures: string[] = []
    try {
      await push(notice)
      return { channel: 'push' }
    } catch (error) {
      failures.push(`push: ${(error as Error).message}`)
    }
    try {
      await mail(notice)
      return { channel: 'mail' }
    } catch (error) {
      failures.push(`mail: ${(error as Error).message}`)
    }
    throw new Error(`no channel delivered the deletion notice (${failures.join('; ')})`)
  }
}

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
    /** Where a mailed notice goes. A host supplies the account's own address; none is guessed here. */
    mailAddress?: () => string | null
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
    notifier:
      opts.notifier ??
      createDeletionNotifier({
        mail: createDeletionMailNotifier(
          opts.mailAddress ? { address: opts.mailAddress } : {},
        ),
      }),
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
