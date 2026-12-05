/**
 * Startup probing (spec 26-local-sync-device-discovery: DISC-002, DISC-003, DISC-038).
 *
 * A device proves its instance name is free before it advertises: three probes 250 ms apart after
 * a random delay under 250 ms, each carrying the QU bit so a defending host can answer at once.
 *
 * Rules encoded here:
 * - The probe schedule never consults the cache; only a live conflicting response counts
 *   (DISC-002 rule 4). This module has no cache at all, which is how that rule is kept.
 * - A conflicting response at any point sends the record back to probing and restarts the cycle
 *   (DISC-002 acceptance, DISC-003 rule 3).
 * - The first delay is the only random part, injected so tests are deterministic (DISC-002 rule 2).
 * - Wake-from-sleep and link changes call `restart()`, which is a full cycle, not a resume
 *   (DISC-002 rule 7).
 */
import { PROBE_COUNT, PROBE_FIRST_DELAY_MAX_MS, PROBE_INTERVAL_MS, SERVICE_TYPE } from './constants'
import type { DnsQuestion } from './wire'

export type ProbeState = 'idle' | 'probing' | 'announced' | 'conflicted'

export interface ProbeStep {
  /** Absolute time the probe is due, in epoch milliseconds. */
  atMs: number
  question: DnsQuestion
}

/** The probe question for a name: qtype ANY, QU set (DISC-002 rules 1 and 5). */
export function probeQuestion(instanceName: string): DnsQuestion {
  return { name: `${instanceName}.${SERVICE_TYPE}`, type: 255, unicastResponse: true }
}

/** Probe times: a random delay under 250 ms, then 250 ms apart, three in total. */
export function planProbeRun(startMs: number, random: () => number): number[] {
  const firstDelay = Math.floor(random() * PROBE_FIRST_DELAY_MAX_MS)
  return Array.from(
    { length: PROBE_COUNT },
    (_, index) => startMs + firstDelay + index * PROBE_INTERVAL_MS,
  )
}

/**
 * The probing state machine. It owns no timer: callers ask for the next step and report back
 * when it fired, so a fake clock drives it in tests and a platform scheduler drives it in an app.
 */
export class ProbeRunner {
  private state: ProbeState = 'idle'
  private steps: ProbeStep[] = []
  private index = 0
  private name = ''

  constructor(private readonly random: () => number = Math.random) {}

  get currentState(): ProbeState {
    return this.state
  }

  get instanceName(): string {
    return this.name
  }

  /** Starts a fresh full cycle for a name (DISC-002 rule 7: wake and link changes restart it). */
  start(instanceName: string, nowMs: number): ProbeStep[] {
    this.name = instanceName
    this.state = 'probing'
    this.index = 0
    this.steps = planProbeRun(nowMs, this.random).map((atMs) => ({
      atMs,
      question: probeQuestion(instanceName),
    }))
    return this.steps
  }

  /** Restarts the cycle after a conflict or a wake (DISC-002 rule 7, DISC-003 rule 3). */
  restart(nowMs: number): ProbeStep[] {
    if (this.name === '') return []
    this.state = 'conflicted'
    const steps = this.start(this.name, nowMs)
    return steps
  }

  /** The steps still ahead of `nowMs`, in order. */
  pending(nowMs: number): ProbeStep[] {
    return this.steps.filter((step) => step.atMs >= nowMs).slice(this.index)
  }

  /** Marks the next due probe as sent. Returns false when there was nothing to send. */
  markSent(nowMs: number): boolean {
    if (this.state !== 'probing') return false
    const step = this.steps[this.index]
    if (!step || step.atMs > nowMs) return false
    this.index += 1
    return true
  }

  /**
   * The cycle ends 250 ms after the third probe with no conflict: the name is unique and the
   * caller may announce (DISC-002 rule 3).
   */
  completeIfDue(nowMs: number): boolean {
    if (this.state !== 'probing') return false
    const last = this.steps[this.steps.length - 1]
    if (!last) return false
    if (this.index < this.steps.length) return false
    if (nowMs < last.atMs + PROBE_INTERVAL_MS) return false
    this.state = 'announced'
    return true
  }

  /** A live conflicting response resets the record to probing (DISC-002 acceptance). */
  onConflict(nowMs: number): ProbeStep[] {
    if (this.state === 'announced' || this.state === 'probing' || this.state === 'conflicted') {
      return this.restart(nowMs)
    }
    return []
  }
}
