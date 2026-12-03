/**
 * Browsing and query scheduling (spec 26-local-sync-device-discovery: DISC-037, DISC-038,
 * DISC-071).
 *
 * Browsing sends multicast queries that repeat on a bounded schedule, so a busy network stays
 * quiet while a new peer still appears promptly.
 *
 * Rules encoded here:
 * - Repetitions are at least one second apart and the interval doubles each time, never shrinking
 *   (DISC-037 rules 1 and 2).
 * - The first query of a continuous browse asks for unicast responses (QU) to fill the cache
 *   quickly; later repetitions are ordinary multicast questions (DISC-038 rules 2 and 3).
 * - A one-shot scan sends a small burst and then relies on the cache (DISC-037 rule 3).
 * - Known answers ride in the query so responders suppress duplicates (DISC-037 rule 2,
 *   DISC-006 rule 5).
 * - Only the app service type is queried, so unrelated chatter never reaches app logic
 *   (DISC-071 rule 1).
 */
import {
  BROWSE_FIRST_INTERVAL_MS,
  ONESHOT_BURST_COUNT,
  ONESHOT_INTERVAL_MS,
  SERVICE_TYPE,
} from './constants'
import type { DnsQuestion, DnsResourceRecord } from './wire'
import { buildQuery } from './wire'

import type { ScanMode } from './browse'
export type { ScanMode }

export interface BrowseStep {
  atMs: number
  /** Only the first step of a continuous browse asks for unicast answers (DISC-038 rule 2). */
  unicastResponse: boolean
}

/** The browse question: PTR for the service type (DISC-071 rule 1). */
export function browseQuestion(unicastResponse: boolean): DnsQuestion {
  return { name: SERVICE_TYPE, type: 12, unicastResponse }
}

/** Query times for a scan: doubling for continuous, a fixed small burst for one-shot. */
export function planBrowse(startMs: number, mode: ScanMode): BrowseStep[] {
  if (mode === 'oneshot') {
    return Array.from({ length: ONESHOT_BURST_COUNT }, (_, index) => ({
      atMs: startMs + index * ONESHOT_INTERVAL_MS,
      unicastResponse: false,
    }))
  }
  const steps: BrowseStep[] = []
  let interval = BROWSE_FIRST_INTERVAL_MS
  let atMs = startMs
  for (let index = 0; index < 32; index += 1) {
    steps.push({ atMs, unicastResponse: index === 0 })
    atMs += interval
    interval *= 2
  }
  return steps
}

/** The encoded query for one step, carrying whatever the cache already knows. */
export function browseQuery(
  step: BrowseStep,
  knownAnswers: DnsResourceRecord[] = [],
  id = 0,
): Uint8Array {
  return buildQuery({ id, questions: [browseQuestion(step.unicastResponse)], knownAnswers })
}

/**
 * The browsing state machine. It holds the plan and the next index; the caller supplies time and
 * the cache's known answers.
 */
export class Browser {
  private steps: BrowseStep[] = []
  private index = 0
  private mode: ScanMode = 'continuous'

  get currentMode(): ScanMode {
    return this.mode
  }

  get remaining(): number {
    return this.steps.length - this.index
  }

  start(nowMs: number, mode: ScanMode): BrowseStep[] {
    this.mode = mode
    this.index = 0
    this.steps = planBrowse(nowMs, mode)
    return this.steps
  }

  /** The next query to send, or undefined when the schedule is exhausted. */
  next(
    nowMs: number,
    knownAnswers: DnsResourceRecord[] = [],
    id = 0,
  ): { step: BrowseStep; bytes: Uint8Array } | undefined {
    const step = this.steps[this.index]
    if (!step || step.atMs > nowMs) return undefined
    this.index += 1
    return { step, bytes: browseQuery(step, knownAnswers, id) }
  }

  /** Restarts the schedule; a pull-to-refresh never stacks a second session (DISC-010 rule 6). */
  restart(nowMs: number, mode: ScanMode): BrowseStep[] {
    return this.start(nowMs, mode)
  }
}
