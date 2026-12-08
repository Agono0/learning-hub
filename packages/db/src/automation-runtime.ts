/**
 * Automation and webhook runtime (lane L7), in the package both hosts depend on.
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
 * Sender: injected, never defaulted. Each host passes the sender it already has: the headless
 * server passes `fetchSender` (`apps/server/src/delivery-sender.ts`), a POST over the
 * address-pinned Node transport with `redirect: 'manual'` and the delivery timeout as an abort, and
 * the web host passes the same pinned transport behind its own `pinnedWebhookSender`. Core
 * re-checks the URL with the host policy before every send, which is a string refusal, and the
 * transport resolves and checks every address at connect time, so a hostname that answers with a
 * private address is refused rather than fetched. There is no fallback to the global fetch.
 *
 * It lives in `packages/db` rather than in one host because the bug was a host that never started
 * it: `apps/server` wired it and `apps/web` did not, and `apps/web` cannot import
 * `@learning-hub/server`. `apps/server/src/automation-runtime.ts` re-exports this file, so the
 * headless server's call site did not move.
 */
import { eventBus, type HubEventMap } from '@learning-hub/core/events'
import { CATALOG_EVENTS, type ActionExecutor } from '@learning-hub/core/automations'
import { dispatchEvent, retryDueRuns, tickDateWatchers, tickSchedules } from './automation-engine'
import { createStoredExecutor } from './automation-executors'
import { workspaceRunQuota } from './repos/automation-quota'
import { resolveEventWorkspace } from './repos/event-workspace'
import { publishEvent, retryDeliveries, type Sender } from './webhook-delivery'
import * as exportBundlesRepo from './repos/export-bundles'

/**
 * The workspace an automation event belongs to comes from the event, never from a constant (A5).
 * `resolveEventWorkspace` reads it out of the payload where the payload names a row that has one: a
 * webhook event names its endpoint, and the endpoint carries its workspace. The personal study
 * events (a card graded, a goal completed) name no workspace at all, because cards, decks, goals and
 * habits have no workspace column in this tree, so those answer with the install's own workspace.
 *
 * The same value goes in as `singleWorkspace`, so an enabled event rule stored in another workspace
 * still fails loudly (logged here) instead of silently never firing.
 */

/**
 * The actions this host can carry out: `wait`, `add_tag` and `send_notification`, from the
 * stored executor in the db package (it gets the rule's workspace and owner from the engine).
 * An action outside that set fails PERMANENTLY with `action_unavailable`, so the run log says
 * so instead of pretending, and retrying does not loop. Actions that write rows, pages or
 * cards need the owner's permission context and are added with their services.
 */
const serverExecutor: ActionExecutor = createStoredExecutor()

export interface AutomationRuntime {
  subscribed: number
  stop: () => void
}

/**
 * One sweep at a time: a call that lands while the previous one is still running returns at once.
 * Exported so the guard can be tested without a timer.
 */
export function serialSweep(run: () => Promise<void>): () => Promise<void> {
  let running = false
  return async () => {
    if (running) return
    running = true
    try {
      await run()
    } finally {
      running = false
    }
  }
}

/** Wire the bus and start the sweeps. Returns a handle to stop them (tests, shutdown). */
export function setupAutomations(opts: {
  /** Required: the host's own pinned delivery transport. No default, so a host cannot inherit one. */
  send: Sender
  sweepMs?: number
  executor?: ActionExecutor
}): AutomationRuntime {
  const { send } = opts
  const executor = opts.executor ?? serverExecutor
  const offs: (() => void)[] = []
  let n = 0

  for (const type of CATALOG_EVENTS) {
    offs.push(
      eventBus.on(type, (payload: HubEventMap[typeof type]) => {
        const data = payload as unknown as Record<string, unknown>
        const sourceId = `${type}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`
        // The event names the workspace it happened in; the install answers for the personal events.
        const { workspaceId } = resolveEventWorkspace(data)
        void publishEvent({ workspaceId, type, data }, { send }).catch((e) =>
          console.error(
            '[automations] webhook publish failed:',
            e instanceof Error ? e.message : e,
          ),
        )
        void dispatchEvent(
          { type, workspaceId, sourceId, payload: data },
          { executor, runQuota: workspaceRunQuota, singleWorkspace: workspaceId },
        ).catch((e) =>
          console.error('[automations] dispatch failed:', e instanceof Error ? e.message : e),
        )
      }),
    )
    n += 1
  }

  // One sweep at a time. Both retry sweeps await work that can outlast the tick, so a tick that
  // started while the last one was still running would read the same rows again. The claim in the
  // repositories is what makes that harmless; this is what keeps it from happening.
  const sweepOnce = serialSweep(async () => {
    await Promise.all([
      tickSchedules({ executor, runQuota: workspaceRunQuota }).catch((e) =>
        console.error('[automations] schedule tick failed:', e),
      ),
      tickDateWatchers({ executor, runQuota: workspaceRunQuota }).catch((e) =>
        console.error('[automations] date watcher tick failed:', e),
      ),
      retryDueRuns({ executor, runQuota: workspaceRunQuota }).catch((e) =>
        console.error('[automations] run retry failed:', e),
      ),
      retryDeliveries({ send }).catch((e) =>
        console.error('[automations] delivery retry failed:', e),
      ),
    ])
    // Scheduled owner exports (SCX-003): due slots build a bundle, failures pause the schedule.
    try {
      exportBundlesRepo.tickExportSchedules()
    } catch (e) {
      console.error('[automations] export schedule tick failed:', e)
    }
  })
  const sweep = setInterval(() => void sweepOnce(), opts.sweepMs ?? 30_000)
  sweep.unref()

  return {
    subscribed: n,
    stop: () => {
      clearInterval(sweep)
      for (const off of offs) off()
    },
  }
}
