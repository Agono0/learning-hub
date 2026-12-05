'use client'

/**
 * Studio feedback tones (spec 39.08 APT-809).
 *
 * The analogy and apprenticeship studios used to build their own oscillator, connect it straight
 * to `ctx.destination` and never register it, so their tones skipped the shared master gain, the
 * soft limiter and `stopAllAudio`, and a tone could keep playing on the next page after a route
 * change. Every studio tone now goes through this one helper, which connects to the master gain
 * and registers a stop function for the length of the tone.
 */
import { getMasterGain, getSharedAudioContext, registerAudioSource } from './audio-graph'

export interface StudioToneSpec {
  /** Tone frequency in hertz at the start. */
  frequency: number
  /** Master gain for the tone, before the shared ceiling applies. */
  gain: number
  /** How long the tone lasts. */
  durationSeconds: number
  /** Oscillator shape, sine unless a studio wants otherwise. */
  type?: OscillatorType
  /** Optional glide target; the glide runs to the end of the tone. */
  sweepToFrequency?: number
}

/**
 * Play one short studio tone through the shared output chain.
 *
 * Resolves when the tone is scheduled, not when it ends. A failure to build the graph is swallowed:
 * no sound is better than an error on a feedback cue.
 */
export async function playStudioTone(spec: StudioToneSpec): Promise<void> {
  try {
    const ctx = await getSharedAudioContext()
    if (!ctx) return
    const master = await getMasterGain()
    if (!master) return

    const now = ctx.currentTime
    const end = now + spec.durationSeconds
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = spec.type ?? 'sine'
    osc.frequency.setValueAtTime(spec.frequency, now)
    if (spec.sweepToFrequency !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(spec.sweepToFrequency, end)
    }
    gain.gain.setValueAtTime(spec.gain, now)
    gain.gain.exponentialRampToValueAtTime(0.001, end)

    osc.connect(gain)
    // The master gain carries the output ceiling and the limiter; never destination.
    gain.connect(master)

    const unregister = registerAudioSource(() => {
      try {
        osc.stop()
      } catch {
        // Already stopped.
      }
    })

    osc.onended = () => unregister()
    osc.start(now)
    osc.stop(end)
  } catch {
    // Audio is a cue, not a requirement.
  }
}
