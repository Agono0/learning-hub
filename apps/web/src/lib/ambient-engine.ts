'use client'

/**
 * Ambient mixer engine (bundle 5, slice 5b).
 *
 * Wires the pure mixer model from `@learning-hub/core` (AMB-020, AMB-100)
 * onto the shared AudioContext from `audio-graph.ts`. The core package owns
 * all state and math (gain curve, headroom, safety caps); this module owns
 * the Web Audio graph:
 *
 *   channel source (looped buffer)
 *     -> channel GainNode (perceptual curve, per-channel ramps)
 *     -> mixer bus GainNode (master curve x headroom scale)
 *     -> duck GainNode (owned by audio-duck.ts, AMB-106)
 *     -> DynamicsCompressorNode (final limiter, anti-clip safety net)
 *     -> shared master gain from audio-graph.ts (app-wide 0.7 ceiling and soft limiter)
 *
 * Buffers are rendered once per (sound id, seed) pair by the deterministic
 * generators in core and then looped, so playback costs no per-sample CPU.
 */

import { MIXER_LIMITS, headroomScale, volumeToGain } from '@learning-hub/core/audio/mixer'
import { applySafetyCapsToMixer, enforceTonalMasterRule } from '@learning-hub/core/audio/safety'
import { renderSound } from '@learning-hub/core/audio/generators'
import { type MixerState } from '@learning-hub/core/audio/mixer'
import {
  getSharedAudioContext,
  getMasterGain,
  installAudioRecoveryListeners,
  registerAudioSource,
} from './audio-graph'

/**
 * Loop length in seconds for rendered textures. Long enough that noise and
 * event textures (rain, birds, cafe) do not audibly repeat; short enough
 * that 8 stereo channels stay under ~50 MB of buffer memory on a 48 kHz
 * device. Documented decision: the spec leaves loop length to us.
 */
export const AMBIENT_LOOP_SECONDS = 16

/** One live channel in the graph. */
interface LiveChannel {
  /** Sound id from the generator registry. */
  sound: string
  /** Seed the current buffer was rendered with; a change means re-render. */
  seed: number
  /** Looping buffer source; swapped with a crossfade on re-render. */
  source: AudioBufferSourceNode
  /** Per-channel gain; all user-facing volume moves ramp through this node. */
  gain: GainNode
  /** Disconnects and stops everything this channel owns. */
  dispose: () => void
  /** Drops this channel from the app-wide stop registry (audio-graph). */
  unregister: () => void
}

/**
 * Renders one channel's loop buffer through the deterministic generator and
 * wraps it in a looping source connected to the channel gain.
 */
function createSource(
  ctx: AudioContext,
  sound: string,
  seed: number,
  destination: AudioNode,
): AudioBufferSourceNode {
  const numSamples = Math.floor(AMBIENT_LOOP_SECONDS * ctx.sampleRate)
  const loop = renderSound(sound, numSamples, ctx.sampleRate, seed)
  const buffer = ctx.createBuffer(loop.channels.length, numSamples, ctx.sampleRate)
  loop.channels.forEach((data, index) => {
    buffer.getChannelData(index).set(data)
  })
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.loop = true
  source.connect(destination)
  return source
}

/** Ramps an AudioParam to `target` over `rampMs`, pop-free. */
function rampTo(param: AudioParam, ctx: AudioContext, target: number, rampMs: number): void {
  const now = ctx.currentTime
  param.cancelScheduledValues(now)
  param.setValueAtTime(param.value, now)
  param.linearRampToValueAtTime(target, now + rampMs / 1000)
}

export class AmbientEngine {
  private ctx: AudioContext | null = null
  private busGain: GainNode | null = null
  /** Exposed so audio-duck.ts can insert its gain node into the chain. */
  duckGain: GainNode | null = null
  private limiter: DynamicsCompressorNode | null = null
  private channels = new Map<string, LiveChannel>()
  /** Last applied mixer state, kept for headroom recomputation. */
  private state: MixerState | null = null
  /** Device-change listener cleanup, installed with the graph (AMB-2001). */
  private recoveryCleanup: (() => void) | null = null

  /**
   * Builds the static part of the graph (bus, duck, limiter) on first use.
   * The engine sits upstream of the app-wide master gain so the existing
   * 0.8 ceiling and `stopAllAudio()` keep working unchanged.
   */
  private async ensureGraph(): Promise<AudioContext> {
    if (this.ctx) return this.ctx
    const ctx = await getSharedAudioContext()
    const master = await getMasterGain()

    this.limiter = ctx.createDynamicsCompressor()
    // Fast, gentle limiter: only catches the rare summed peak that slips
    // past the headroom accounting; it is a safety net, not a mixer control.
    this.limiter.threshold.setValueAtTime(-6, ctx.currentTime)
    this.limiter.knee.setValueAtTime(3, ctx.currentTime)
    this.limiter.ratio.setValueAtTime(12, ctx.currentTime)
    this.limiter.attack.setValueAtTime(0.003, ctx.currentTime)
    this.limiter.release.setValueAtTime(0.25, ctx.currentTime)
    this.limiter.connect(master)

    this.duckGain = ctx.createGain()
    this.duckGain.connect(this.limiter)

    this.busGain = ctx.createGain()
    this.busGain.connect(this.duckGain)

    // Recovery listeners are installed with the graph: a device change pauses
    // rather than letting the soundscape jump to a speaker (AMB-2001).
    this.recoveryCleanup ??= installAudioRecoveryListeners()

    this.ctx = ctx
    return ctx
  }

  /**
   * Reconciles the live graph with a new mixer state. Pure model first:
   * safety caps (AMB-105) are applied before anything reaches the graph, and
   * the tonal/master rule can lower the effective master for this apply.
   */
  async applyMixer(next: MixerState, opts?: { fadeMs?: number }): Promise<void> {
    const ctx = await this.ensureGraph()
    const safe = applySafetyCapsToMixer(next)
    const adjustment = enforceTonalMasterRule(safe)
    const state = adjustment.state
    const scale = headroomScale(state)
    const now = ctx.currentTime

    // Bus carries master curve x headroom; per-channel gains stay relative.
    // The bus ramp uses the caller's fade when given (audio sessions ramp
    // resumes from zero over 300 ms, AMB-104 rule 4) and the minimum
    // anti-pop ramp otherwise.
    rampTo(
      this.busGain!.gain,
      ctx,
      volumeToGain(state.masterVolume) * scale * MIXER_LIMITS.masterGainCap,
      opts?.fadeMs ?? MIXER_LIMITS.minToggleRampMs,
    )

    const wanted = new Map(state.channels.map((c) => [c.sound, c]))

    // Remove channels that are gone or switched off: ramp out, then stop.
    for (const [sound, live] of this.channels) {
      const channel = wanted.get(sound)
      if (channel && channel.on && (channel.seed ?? 0) === live.seed) continue
      rampTo(live.gain.gain, ctx, 0, MIXER_LIMITS.minToggleRampMs)
      const dying = live
      this.channels.delete(sound)
      // Stop after the fade completes; the timer only owns disposal.
      setTimeout(() => dying.dispose(), MIXER_LIMITS.minToggleRampMs + 60)
    }

    // Add or update wanted channels.
    for (const channel of state.channels) {
      if (!channel.on) continue
      const seed = channel.seed ?? 0
      const target = volumeToGain(channel.volume)
      const live = this.channels.get(channel.sound)

      if (!live) {
        // New channel: fresh render, start from silence, ramp in (rule 3).
        const gain = ctx.createGain()
        gain.gain.setValueAtTime(0, now)
        gain.connect(this.busGain!)
        const source = createSource(ctx, channel.sound, seed, gain)
        source.start()
        const liveChannel: LiveChannel = {
          sound: channel.sound,
          seed,
          source,
          gain,
          dispose: () => {
            liveChannel.unregister()
            try {
              source.stop()
            } catch {
              /* already stopped */
            }
            source.disconnect()
            gain.disconnect()
          },
          unregister: () => {},
        }
        // Global stopAllAudio() and route-change silence reach every channel
        // through this registry, not through the engine knowing who called.
        liveChannel.unregister = registerAudioSource(() => this.stopChannel(channel.sound))
        this.channels.set(channel.sound, liveChannel)
        rampTo(gain.gain, ctx, target, MIXER_LIMITS.startRampMs)
      } else if ((channel.seed ?? 0) !== live.seed) {
        // Reseed: crossfade the old texture into the new render over 600ms
        // (MIXER_LIMITS.crossfadeMs). Old and new buffers run on separate
        // gain nodes for the fade, then the old branch is disposed.
        const fade = MIXER_LIMITS.crossfadeMs
        const newGain = ctx.createGain()
        newGain.gain.setValueAtTime(0, now)
        newGain.connect(this.busGain!)
        const fresh = createSource(ctx, channel.sound, seed, newGain)
        fresh.start()
        rampTo(newGain.gain, ctx, target, fade)
        rampTo(live.gain.gain, ctx, 0, fade)
        const old = live
        setTimeout(() => old.dispose(), fade + 60)
        const freshChannel: LiveChannel = {
          sound: channel.sound,
          seed,
          source: fresh,
          gain: newGain,
          dispose: () => {
            freshChannel.unregister()
            try {
              fresh.stop()
            } catch {
              /* already stopped */
            }
            fresh.disconnect()
            newGain.disconnect()
          },
          unregister: () => {},
        }
        freshChannel.unregister = registerAudioSource(() => this.stopChannel(channel.sound))
        this.channels.set(channel.sound, freshChannel)
      } else {
        rampTo(live.gain.gain, ctx, target, MIXER_LIMITS.minToggleRampMs)
      }
    }

    this.state = state
  }

  /**
   * Stops one channel and forgets it (AMB-40804 rule 3). Clearing the map entry and the
   * remembered state matters as much as stopping the nodes: a global stop that left the
   * engine believing the channel was live would show "active" over silence and would not
   * restart it on the next applyMixer.
   */
  private stopChannel(sound: string): void {
    const live = this.channels.get(sound)
    if (!live) return
    this.channels.delete(sound)
    live.dispose()
    this.state = null
  }

  /** Stops every channel and releases the graph nodes. */
  dispose(): void {
    for (const live of this.channels.values()) live.dispose()
    this.channels.clear()
    this.busGain?.disconnect()
    this.duckGain?.disconnect()
    this.limiter?.disconnect()
    this.ctx = null
    this.busGain = null
    this.duckGain = null
    this.limiter = null
    this.state = null
  }
}

/** Shared engine singleton; the mixer UI and scene screen both drive this. */
export const ambientEngine = new AmbientEngine()
