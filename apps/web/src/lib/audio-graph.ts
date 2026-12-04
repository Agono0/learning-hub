'use client'

/**
 * Unified Audio Graph Singleton (Rule #2 runtime-neutral / browser-only).
 *
 * Provides a single shared AudioContext, master gain stage with soft anti-pop ramps,
 * mobile autoplay gesture-unlock, and a global stopAllAudio() hook to prevent
 * multiple audio contexts from clashing or leaking across navigation.
 */

import { OUTPUT_CEILING, RAMP_MS, clampToCeiling } from '@learning-hub/core/audio/volume-safety'
// Recovery rules live in core and are imported by path so this file does not
// need the core barrel (AMB-2000, AMB-2001, AMB-2002).
import {
  IDLE_INTERRUPTION_STATE,
  applyInterruption,
  resumeGain,
  type InterruptionEvent,
  type InterruptionState,
} from '@learning-hub/core/audio/recovery/interruption'
import {
  NO_REBUILDS,
  planRebuild,
  recordRebuild,
  type RebuildState,
} from '@learning-hub/core/audio/recovery/context-recovery'
import {
  NO_DEVICE_CHANGE,
  applyDeviceChange,
  deviceForPlayback,
  type DeviceChangeState,
  type OutputDevice,
} from '@learning-hub/core/audio/recovery/device-change'

let sharedContext: AudioContext | null = null
let masterGain: GainNode | null = null
let outputLimiter: DynamicsCompressorNode | null = null
const activeSources = new Set<() => void>()

/** The gain the user asked for, kept so a resume never jumps to full volume. */
let userGain: number | null = null
let interruption: InterruptionState = IDLE_INTERRUPTION_STATE
let rebuilds: RebuildState = NO_REBUILDS
let devices: DeviceChangeState = NO_DEVICE_CHANGE

/** Thrown when the rebuild budget is spent, so a caller stops retrying (AMB-2002 rule 5). */
export class AudioRecoveryStoppedError extends Error {
  constructor() {
    super('Audio recovery stopped after repeated failures.')
    this.name = 'AudioRecoveryStoppedError'
  }
}

/**
 * Retrieves the shared AudioContext, creating and unlocking it if necessary.
 */
export async function getSharedAudioContext(): Promise<AudioContext> {
  if (typeof window === 'undefined') {
    throw new Error('Web Audio is only supported in browser environments.')
  }

  if (!sharedContext) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    sharedContext = new AudioContextClass()

    masterGain = sharedContext.createGain()
    // App-wide output ceiling (AMB-2400): the master gain is capped at 0.7 of
    // full scale and can only go lower. A soft knee limiter sits between the
    // master and the output so a transient is rounded, not clipped. Its
    // threshold is the limiter peak in decibels; the knee starts below it.
    masterGain.gain.setValueAtTime(OUTPUT_CEILING.masterGain, sharedContext.currentTime)
    outputLimiter = sharedContext.createDynamicsCompressor()
    const peakDb = 20 * Math.log10(OUTPUT_CEILING.limiterPeak)
    const kneeDb = 20 * Math.log10(OUTPUT_CEILING.limiterKnee)
    outputLimiter.threshold.setValueAtTime(kneeDb, sharedContext.currentTime)
    outputLimiter.knee.setValueAtTime(Math.max(0, peakDb - kneeDb), sharedContext.currentTime)
    outputLimiter.ratio.setValueAtTime(20, sharedContext.currentTime)
    outputLimiter.attack.setValueAtTime(0.003, sharedContext.currentTime)
    outputLimiter.release.setValueAtTime(0.1, sharedContext.currentTime)
    masterGain.connect(outputLimiter)
    outputLimiter.connect(sharedContext.destination)
  }

  if (sharedContext.state === 'suspended' || sharedContext.state === 'closed') {
    // A suspended or closed context is a rebuild, not a silent no-op: the
    // rebuild is counted, three failures inside ten minutes stop the retrying
    // (AMB-2002 rule 5), and a browser that blocks autoplay asks for a gesture
    // rather than failing quietly (rule 2).
    // No soundscape snapshot is tracked in apps/web yet: this graph is built
    // before any scene starts, so a suspended or closed context here has no
    // scene, gains or loop position to restore. Null is passed deliberately and
    // the rebuild is still counted, still gives up after three failures in ten
    // minutes, and still resumes the context (AMB-2002 rules 1 and 5).
    const decision = planRebuild({
      status: sharedContext.state,
      snapshot: null,
      nowMs: Date.now(),
      gestureAvailable: true,
      state: rebuilds,
    })
    if (decision.action === 'give_up') throw new AudioRecoveryStoppedError()
    if (decision.action === 'rebuild') {
      try {
        await sharedContext.resume()
        rebuilds = recordRebuild(rebuilds, 'ok', Date.now())
      } catch {
        rebuilds = recordRebuild(rebuilds, 'failed', Date.now())
      }
    }
  }

  return sharedContext
}

/**
 * Returns the master gain node for volume control.
 */
export async function getMasterGain(): Promise<GainNode> {
  await getSharedAudioContext()
  return masterGain!
}

/**
 * Sets master volume with a smooth audio ramp to eliminate pops and clicks.
 * The target is held under the output ceiling and the ramp never runs longer
 * than one second (AMB-2400, AMB-2401). A ramp that is interrupted restarts
 * from the gain playing now, because the start value is read from the node.
 */
export async function setMasterVolume(
  volume: number,
  rampMs: number = RAMP_MS.slider,
): Promise<void> {
  const gain = await getMasterGain()
  const ctx = await getSharedAudioContext()
  const target = clampToCeiling(volume)
  // Remembered so an interruption resumes at the user's own gain, never louder
  // (AMB-2000 rule 6).
  userGain = target
  rampMs = Math.min(rampMs, RAMP_MS.max)
  const now = ctx.currentTime
  gain.gain.cancelScheduledValues(now)
  gain.gain.setValueAtTime(gain.gain.value, now)
  gain.gain.linearRampToValueAtTime(target, now + rampMs / 1000)
}

/**
 * Applies one platform audio-focus event to the shared graph (AMB-2000).
 * A ducking event lowers the master by 12 dB, a transient pauses and returns
 * true, a permanent event pauses and stays paused. Returns whether playback
 * should stop.
 */
export async function applyAudioInterruption(event: InterruptionEvent | null): Promise<boolean> {
  const decision = applyInterruption(interruption, event)
  interruption = decision.state
  if (decision.action === 'duck') {
    const ducked = resumeGain(interruption) * 10 ** (decision.duckDb / 20)
    await setMasterVolume(ducked, RAMP_MS.slider)
  }
  if (decision.action === 'restore' || decision.action === 'resume') {
    await setMasterVolume(userGain ?? OUTPUT_CEILING.masterGain, decision.fadeMs || RAMP_MS.slider)
  }
  return decision.action === 'pause' || decision.action === 'stay_paused'
}

/** The interruption state, for the bar's paused reason (AMB-2000). */
export function audioInterruptionState(): InterruptionState {
  return interruption
}

/**
 * Applies an output device change to the shared graph (AMB-2001). A device that
 * disappears or changes away from the active one pauses playback and is never
 * silently replaced: the caller gets the device audio may use, or null.
 */
export function applyAudioDeviceChange(
  next: OutputDevice | null,
  connectedThisSession = false,
): { paused: boolean; device: OutputDevice | null } {
  const decision = applyDeviceChange(devices, next, connectedThisSession)
  devices = decision.state
  const device = deviceForPlayback(devices)
  if (decision.action === 'pause' || device === null) {
    stopAllAudio()
    return { paused: true, device: null }
  }
  return { paused: decision.action === 'prompt', device }
}

/** How many times the graph has been rebuilt, for the diagnostics line (AMB-2002 rule 7). */
export function audioRebuildCount(): number {
  return rebuilds.rebuilds
}

/**
 * Installs the browser listeners the recovery rules need. A device change pauses
 * playback instead of letting audio jump to a speaker, and a device that
 * disappears is never silently replaced (AMB-2001 rules 1 and 6). Returns a
 * cleanup function; the ambient engine installs it when it builds its graph.
 */
export function installAudioRecoveryListeners(): () => void {
  const devices = typeof navigator === 'undefined' ? undefined : navigator.mediaDevices
  if (!devices || typeof devices.addEventListener !== 'function') return () => {}
  const onDeviceChange = (): void => {
    applyAudioDeviceChange(null)
  }
  devices.addEventListener('devicechange', onDeviceChange)
  return () => devices.removeEventListener('devicechange', onDeviceChange)
}

/**
 * Registers an active sound source so it can be stopped globally on route changes.
 * Returns an unregister cleanup function.
 */
export function registerAudioSource(stopFn: () => void): () => void {
  activeSources.add(stopFn)
  return () => {
    activeSources.delete(stopFn)
  }
}

/**
 * Stops all currently active sounds across the application and clears sources.
 */
export function stopAllAudio(): void {
  for (const stop of activeSources) {
    try {
      stop()
    } catch {
      /* Ignore individual stop errors */
    }
  }
  activeSources.clear()

  if (masterGain && sharedContext) {
    const now = sharedContext.currentTime
    masterGain.gain.cancelScheduledValues(now)
    masterGain.gain.setValueAtTime(OUTPUT_CEILING.masterGain, now)
  }
}
