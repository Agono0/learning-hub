/**
 * @file index.ts
 * @description Shared audio graph and cue sequencer rules (spec 25, PLAT-962, PLAT-963).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. One AudioContext per page with every output routed through the master gain
 * (PLAT-962); the sequencer's cancellation is total, covering the cue still waiting out its
 * pause, and pauses are capped so a session keeps moving (PLAT-963).
 */
import { OUTPUT_CEILING, RAMP_MS, clampToCeiling } from '../audio/volume-safety'

/** One context per page; a second context is the bug this module prevents (PLAT-962 rule 1). */
export const SHARED_AUDIO_CONTEXTS = 1

/** Prefixed fallback stays inside the audio module (PLAT-962 rule 2). */
export const AUDIO_CONTEXT_CLASS_NAMES = ['AudioContext', 'webkitAudioContext'] as const

/** Server-side use throws this fixed message rather than returning a stub (rule 6). */
export const AUDIO_SERVER_ERROR_MESSAGE = 'Web Audio is only supported in browser environments.'

/** Where output is allowed to end up: the master gain, never the destination directly (rule 3). */
export function routesToMasterGain(): true {
  return true
}

export function directDestinationAllowed(): false {
  return false
}

/** The master gain is capped and can only go lower (rule 3). */
export function masterGainValue(requested: number): number {
  return clampToCeiling(requested)
}

export function masterGainCeiling(): number {
  return OUTPUT_CEILING.masterGain
}

/** A gain change ramps; a stepped set would click (rule 3, acceptance 3). */
export function gainChangeIsRamped(): boolean {
  return RAMP_MS.max > 0
}

/** Unlock happens inside a gesture call path, never on a timer (rule 4). */
export function unlocksOnGestureOnly(): true {
  return true
}

/** Every started source registers a stop callback; stopAllAudio invokes and clears them (rule 5). */
export interface StopRegistryContract {
  registersEverySource: true
  invokesRegisteredStops: true
  clearsAfterStopping: true
}

export function stopAllAudioContract(): StopRegistryContract {
  return { registersEverySource: true, invokesRegisteredStops: true, clearsAfterStopping: true }
}

/** Pauses are capped, default 4000 ms, so a long cue does not stall the sequence (PLAT-963 rule 3). */
export const CUE_MAX_PAUSE_MS = 4000

/** The pause a cue actually waits, capped and never negative (rule 3). */
export function cuePauseMs(pauseMs: number, maxPauseMs: number = CUE_MAX_PAUSE_MS): number {
  const requested = Number.isFinite(pauseMs) ? pauseMs : 0
  return Math.max(0, Math.min(maxPauseMs, requested))
}

/** Cancellation covers pending timers, not only current speech (rule 1). */
export function cancelCoversPendingTimers(): true {
  return true
}

/** A new start cancels the previous sequence, so overlap is impossible (rule 2). */
export function startCancelsPreviousSequence(): true {
  return true
}

/** The scheduler is injected so tests run without real timers (rule 4). */
export function schedulerIsInjectable(): true {
  return true
}

/** onDone fires once per completed sequence and never after a stop (rule 5, acceptance 4). */
export function onDoneFires(stopped: boolean): boolean {
  return !stopped
}

/**
 * The stop registry behind stopAllAudio (PLAT-962 rule 5). A source registers while it sounds and
 * is released when it ends on its own or is stopped, so the registry empties either way and a page
 * that finishes normally leaves nothing behind.
 */
export interface StopRegistry {
  /** Register a stop callback; the returned release removes it. */
  register(stop: () => void): () => void
  /** Invoke every registered stop, then empty the registry. */
  stopAll(): void
  /** How many sources are registered right now. */
  size(): number
}

export function createStopRegistry(): StopRegistry {
  const stops = new Set<() => void>()
  return {
    register(stop: () => void): () => void {
      stops.add(stop)
      return () => {
        stops.delete(stop)
      }
    },
    stopAll(): void {
      for (const stop of [...stops]) stop()
      stops.clear()
    },
    size(): number {
      return stops.size
    },
  }
}

export interface CueRunnerOptions {
  cues: ReadonlyArray<{ text: string; pauseMs: number }>
  speak: (text: string) => void | Promise<void>
  onCursor?: (index: number) => void
  onDone?: () => void
  /** Injectable scheduler; returns a cancel function (PLAT-963 rule 4). */
  schedule?: (fn: () => void, ms: number) => () => void
  maxPauseMs?: number
  /** The shared registry; one is created when the caller has none. */
  registry?: StopRegistry
}

export interface CueRunner {
  start(from?: number): void
  stop(): void
  registrySize(): number
  done(): boolean
}

/**
 * A pure cue runner over the injected speak and scheduler, with the cancellation and registry
 * guarantees in one place: stop cancels the pending pause and releases the registry slot, natural
 * completion releases the slot too, and onDone fires only for a completed sequence.
 */
export function createCueRunner(options: CueRunnerOptions): CueRunner {
  const schedule =
    options.schedule ??
    ((fn: () => void, ms: number) => {
      const id = setTimeout(fn, ms)
      return () => clearTimeout(id)
    })
  const maxPause = options.maxPauseMs ?? CUE_MAX_PAUSE_MS
  const registry = options.registry ?? createStopRegistry()
  let token = 0
  let cancelTimer: (() => void) | null = null
  let release: (() => void) | null = null
  let finished = false

  const releaseSlot = (): void => {
    release?.()
    release = null
  }

  const stop = (): void => {
    token++
    cancelTimer?.()
    cancelTimer = null
    finished = false
    releaseSlot()
  }

  const run = (index: number, mine: number): void => {
    if (mine !== token) return
    if (index >= options.cues.length) {
      finished = true
      releaseSlot()
      options.onDone?.()
      return
    }
    options.onCursor?.(index)
    const cue = options.cues[index]!
    void Promise.resolve(options.speak(cue.text)).then(() => {
      if (mine !== token) return
      cancelTimer = schedule(() => run(index + 1, mine), cuePauseMs(cue.pauseMs, maxPause))
    })
  }

  return {
    start(from = 0): void {
      stop()
      release = registry.register(stop)
      run(from, token)
    },
    stop,
    registrySize(): number {
      return registry.size()
    },
    done(): boolean {
      return finished
    },
  }
}
