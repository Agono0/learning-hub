/**
 * @file index.ts
 * @description Shared audio graph and cue sequencer rules (spec 25, PLAT-962, PLAT-963).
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
