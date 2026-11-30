/**
 * Learning HUB server: automation and webhook runtime (lane L7).
 *
 * Subscribes every automatable event on the core event bus and, for each one, (1) publishes
 * it to the stored webhook endpoints (signed, retried) and (2) dispatches it to the
 * automation rules. Two timers sweep schedule slots and due retries. Nothing here waits on
 * the learning engine: the bus is synchronous, so each handler returns a promise that is
 * caught and logged, never awaited by the emitter.
 *
 * The legacy `LEARNING_HUB_WEBHOOKS` env hook in `webhooks.ts` keeps working beside this;
 * stored endpoints are the managed, signed alternative.
 *
 * Sender limits, stated plainly: this sender uses global fetch with `redirect: 'manual'` and
 * a 10 second abort, and core re-checks the URL with the host policy before every send. It
 * does NOT pin the resolved address at connect time, so a hostname that answers with a
 * private address is not refused here (the web host has a pinned fetch; moving this sender
 * onto it is tracked in the PR description). Do not expose this server to untrusted rule
 * authors until that is done.
 */
import { eventBus, type HubEventMap } from '@learning-hub/core'
import {
  CATALOG_EVENTS,
  type ActionExecutor,
  type PlannedAction,
} from '@learning-hub/core/automations'
import {
  dispatchEvent,
  exportBundlesRepo,
  publishEvent,
  retryDeliveries,
  retryDueRuns,
  tickDateWatchers,
  tickSchedules,
  type Sender,
} from '@learning-hub/db'

/** The workspace id the single-user server stores local data under. */
const LOCAL_WORKSPACE = 'local'

/** Real network sender: POST the body, never follow a redirect, abort after the timeout. */
export const fetchSender: Sender = async ({ url, headers, body, timeoutMs }) => {
  const started = Date.now()
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body,
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    })
    return { status: res.status, durationMs: Date.now() - started }
  } catch (err) {
    const timedOut = err instanceof Error && err.name === 'TimeoutError'
    return { error: timedOut ? 'timeout' : 'network error', durationMs: Date.now() - started }
  }
}

/** Longest sleep a `wait` action performs inside a run. */
const MAX_WAIT_MS = 60_000

/**
 * The actions this host can carry out. An action outside this table fails PERMANENTLY with
 * `action_unavailable`, so the run log says so instead of pretending, and retrying does not
 * loop. Actions that write pages, rows or cards need the owner's permission context and are
 * added with their services.
 */
export const serverExecutor: ActionExecutor = async (action: PlannedAction) => {
  if (action.type === 'wait') {
    const ms = Math.min(MAX_WAIT_MS, Number(action.params['seconds'] ?? 0) * 1000)
    await new Promise((r) => setTimeout(r, ms))
    return { ok: true }
  }
  return {
    ok: false,
    error: {
      code: 'action_unavailable',
      message: `${action.type} is not available on this host yet`,
    },
  }
}

export interface AutomationRuntime {
  subscribed: number
  stop: () => void
}

/** Wire the bus and start the sweeps. Returns a handle to stop them (tests, shutdown). */
export function setupAutomations(
  opts: { sweepMs?: number; send?: Sender; executor?: ActionExecutor } = {},
): AutomationRuntime {
  const send = opts.send ?? fetchSender
  const executor = opts.executor ?? serverExecutor
  const offs: (() => void)[] = []
  let n = 0

  for (const type of CATALOG_EVENTS) {
    offs.push(
      eventBus.on(type, (payload: HubEventMap[typeof type]) => {
        const data = payload as unknown as Record<string, unknown>
        const sourceId = `${type}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`
        void publishEvent({ workspaceId: LOCAL_WORKSPACE, type, data }, { send }).catch((e) =>
          console.error(
            '[automations] webhook publish failed:',
            e instanceof Error ? e.message : e,
          ),
        )
        void dispatchEvent(
          { type, workspaceId: LOCAL_WORKSPACE, sourceId, payload: data },
          { executor },
        ).catch((e) =>
          console.error('[automations] dispatch failed:', e instanceof Error ? e.message : e),
        )
      }),
    )
    n += 1
  }

  const sweep = setInterval(() => {
    void tickSchedules({ executor }).catch((e) =>
      console.error('[automations] schedule tick failed:', e),
    )
    void tickDateWatchers({ executor }).catch((e) =>
      console.error('[automations] date watcher tick failed:', e),
    )
    // Scheduled owner exports (SCX-003): due slots build a bundle, failures pause the schedule.
    try {
      exportBundlesRepo.tickExportSchedules()
    } catch (e) {
      console.error('[automations] export schedule tick failed:', e)
    }
    void retryDueRuns({ executor }).catch((e) =>
      console.error('[automations] run retry failed:', e),
    )
    void retryDeliveries({ send }).catch((e) =>
      console.error('[automations] delivery retry failed:', e),
    )
  }, opts.sweepMs ?? 30_000)
  sweep.unref()

  return {
    subscribed: n,
    stop: () => {
      clearInterval(sweep)
      for (const off of offs) off()
    },
  }
}
