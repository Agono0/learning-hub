'use client'

/**
 * Unified Audio Graph Singleton (Rule #2 runtime-neutral / browser-only).
 *
 * Provides a single shared AudioContext, master gain stage with soft anti-pop ramps,
 * mobile autoplay gesture-unlock, and a global stopAllAudio() hook to prevent
 * multiple audio contexts from clashing or leaking across navigation.
 */

import { OUTPUT_CEILING, RAMP_MS, clampToCeiling } from '@learning-hub/core'

let sharedContext: AudioContext | null = null
let masterGain: GainNode | null = null
let outputLimiter: DynamicsCompressorNode | null = null
const activeSources = new Set<() => void>()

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

  if (sharedContext.state === 'suspended') {
    try {
      await sharedContext.resume()
    } catch {
      /* User gesture may still be required */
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
  rampMs = Math.min(rampMs, RAMP_MS.max)
  const now = ctx.currentTime
  gain.gain.cancelScheduledValues(now)
  gain.gain.setValueAtTime(gain.gain.value, now)
  gain.gain.linearRampToValueAtTime(target, now + rampMs / 1000)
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
