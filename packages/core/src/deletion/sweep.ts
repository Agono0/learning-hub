/**
 * The account deletion sweep, once, for every host (spec 22.17, REL-1905).
 *
 * Two hosts run deletions: the headless server (`apps/server`) and the web app's Node process
 * (`apps/web/instrumentation.ts`). They must not each carry their own timer around their own copy of
 * the order of operations, because a second copy is how the two drift apart: one keeps the pause
 * check, the other forgets it, and nobody finds out until a deletion that should have waited did
 * not. So the sequence lives here, and a host supplies only the runner, the notifier and the clock.
 *
 * The sequence, in order:
 *
 *   1. the requests whose reminder is due, one notice each (REL-1903 rule 6);
 *   2. every due account through the host's runner, which owns the transaction per account;
 *   3. one notice per outcome class from the run (REL-1905 rule 6).
 *
 * A notifier that throws never stops the run, and a run that throws never stops the timer. Both are
 * logged and counted, because a sweep that dies quietly is the same failure as a registry that names
 * tables that do not exist: the promise is still made, and nothing runs.
 */
import { deletionNotices, notifyQuietly, reminderNotice, type DeletionNotifier } from './notify'
import type { RunSummary } from './run'

/** Hourly. The query behind it is one indexed read, so an idle sweep costs a read an hour. */
export const SWEEP_INTERVAL_MS = 3_600_000

export interface DeletionSweepDeps {
  /** The host's run over the database. Throws when the database is unreachable. */
  readonly run: () => RunSummary
  /** Requests whose one reminder is due now. Omitted by a host that has no reminder read. */
  readonly dueReminders?: () => readonly { readonly scheduledFor: string }[]
  /** The host's sender. Omitted when the host has none, and then nothing is delivered. */
  readonly notifier?: DeletionNotifier
  readonly log?: (line: string) => void
}

export interface DeletionSweepResult {
  readonly summary: RunSummary
  readonly notices: { readonly sent: number; readonly failed: number }
}

/** One sweep: reminders, then the run, then the outcome notices. */
export async function deletionSweep(deps: DeletionSweepDeps): Promise<DeletionSweepResult> {
  const log = deps.log ?? ((line: string) => console.log(line))
  const reminders = (deps.dueReminders?.() ?? []).map((request) => reminderNotice(request))
  const summary = deps.run()
  const notices = [...reminders, ...deletionNotices(summary)]
  const delivered = await notifyQuietly(deps.notifier, notices, log)
  if (summary.completed > 0 || summary.failed > 0 || summary.paused > 0) {
    log(
      `[deletion] ${summary.completed} completed, ${summary.failed} failed, ${summary.paused} paused` +
        (notices.length > 0 ? `, ${delivered.sent} notice(s) sent` : ''),
    )
  }
  return { summary, notices: delivered }
}

export interface DeletionSweepTimer {
  readonly stop: () => void
  /** One sweep now, through the same deps the timer uses. A throw becomes a log line and null. */
  readonly once: () => Promise<DeletionSweepResult | null>
}

/**
 * The timer both hosts start. `once` exists so a host can run the first sweep at startup instead of
 * waiting an hour, and so a test can drive one sweep without waiting for one.
 */
export function startDeletionSweepTimer(
  deps: DeletionSweepDeps & { readonly intervalMs?: number },
): DeletionSweepTimer {
  const log = deps.log ?? ((line: string) => console.log(line))
  const once = async (): Promise<DeletionSweepResult | null> => {
    try {
      return await deletionSweep({ ...deps, log })
    } catch (error) {
      log(`[deletion] sweep failed: ${error instanceof Error ? error.message : String(error)}`)
      return null
    }
  }
  const timer: ReturnType<typeof setInterval> = setInterval(
    () => void once(),
    deps.intervalMs ?? SWEEP_INTERVAL_MS,
  )
  // A server that is shutting down must not be held open by the sweep; a browser timer has no unref.
  if (typeof timer === 'object' && timer !== null && 'unref' in timer) timer.unref()
  return { stop: () => clearInterval(timer), once }
}
