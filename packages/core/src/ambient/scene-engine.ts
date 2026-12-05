/**
 * Learning HUB — Focus scene engine (AMB-020, AMB-103, AMB-1201, AMB-1205).
 *
 * Pure transition planning for the ambient screen. The Web Audio layer
 * (`apps/web/src/lib/ambient-engine.ts`) knows how to build a graph; this
 * module decides *what* the graph must do when the user switches scene, so
 * the rules are unit-testable without a browser and the native shell can
 * reuse them unchanged.
 *
 * Rules encoded here (from 08.03 and 08.12):
 * - Every gain move ramps: a toggle never cuts below `minToggleRampMs` (80 ms,
 *   AMB-100 rule 3), a scene switch crossfades over `crossfadeMs` (400 ms,
 *   AMB-103 rule 3) and playback from silence fades in over `startRampMs`.
 * - A channel that is in both scenes and did not change produces no step, so
 *   a switch never restarts a texture the user is already listening to
 *   (AMB-101 rule 3: an intensity change must not reset the noise buffer).
 * - A channel whose generator is unavailable is isolated: it is reported with
 *   a reason and left out of the plan instead of failing the whole scene
 *   (AMB-100 rule 5).
 * - The plan never runs more than `maxChannels` sources at once. When the
 *   outgoing and incoming sets together exceed it, the switch is split into
 *   two phases — fade the removed channels out, then fade the new ones in —
 *   instead of silently dropping a channel (AMB-100 rule 7).
 * - The incoming mixer's headroom scale is applied to every step, so eight
 *   full-volume channels cannot clip during or after the switch (rule 2).
 */
import {
  MIXER_LIMITS,
  headroomScale,
  volumeToGain,
  type ChannelFailure,
  type MixerChannel,
  type MixerState,
} from '../audio/mixer'
import type { Scene } from './scene'

/** One instruction for the audio layer, in execution order. */
export interface ChannelStep {
  /** Sound id from the generator registry. */
  sound: string
  /** `start` fades a new source in, `stop` fades an old one out, `ramp` moves a live one. */
  action: 'start' | 'stop' | 'ramp'
  /** Linear gain the step starts from (already through the perceptual curve). */
  fromGain: number
  /** Linear gain the step ends on. */
  toGain: number
  /** Ramp length in milliseconds; never below {@link MIXER_LIMITS.minToggleRampMs}. */
  rampMs: number
  /** Constant-power pan, -1..1, when the scene sets one. */
  pan?: number
  /**
   * Seed the generator must use. A changed seed on a live channel means the
   * buffer is re-rendered; the step keeps the gain ramp so the swap is silent.
   */
  seed?: number
  /** 1 = fade out what the old scene owned, 2 = fade in what the new one adds. */
  phase: 1 | 2
}

/** The master gain move that runs alongside the channel steps. */
export interface MasterStep {
  fromGain: number
  toGain: number
  rampMs: number
}

/** A channel the target scene asked for that cannot play on this device. */
export interface UnavailableChannel {
  sound: string
  reason: ChannelFailure['reason']
}

/** Everything the audio layer needs to perform one scene switch. */
export interface SceneTransition {
  /** Channel steps in execution order (phase 1 before phase 2). */
  steps: ChannelStep[]
  /** Master volume ramp for the switch. */
  master: MasterStep
  /** Pre-gain applied to every channel so the mix cannot clip. */
  headroom: number
  /** Channels dropped from the plan, with the reason each was refused. */
  unavailable: UnavailableChannel[]
  /** 1 when the switch is a single crossfade, 2 when it is phased. */
  phases: 1 | 2
  /** Milliseconds until the last ramp settles. */
  totalMs: number
}

export interface ScenePlanOptions {
  /**
   * Whether a generator can start on this device. Defaults to every sound
   * being available; the caller passes the registry check plus any runtime
   * failure it already knows about (a channel that failed to start).
   */
  isAvailable?: (sound: string) => boolean
  /** Crossfade length override; clamped to at least the toggle minimum. */
  crossfadeMs?: number
  /**
   * Keep the incoming seeds as the scene stores them. Off by default: a
   * restored scene re-seeds per session so a loop never audibly repeats
   * (AMB-100 rule 4).
   */
  keepSeeds?: boolean
  /** Seed source for channels that arrive without one. Defaults to `Math.random`. */
  randomSeed?: () => number
}

/** The mixer a scene document describes (channels + master), independent of storage. */
export function mixerFromScene(scene: Scene): MixerState {
  return {
    channels: scene.mixer.channels.map((c) => ({ ...c })),
    masterVolume: scene.mixer.masterVolume,
    duckingEnabled: scene.mixer.duckingEnabled,
  }
}

/**
 * Plans the switch from the mixer playing now to a scene. Pure: the returned
 * plan is a value, and {@link applySceneTransition} gives the state the model
 * must hold once the audio layer finished it.
 */
export function planSceneTransition(
  current: MixerState,
  scene: Scene,
  options: ScenePlanOptions = {},
): SceneTransition {
  const crossfadeMs = Math.max(
    MIXER_LIMITS.minToggleRampMs,
    options.crossfadeMs ?? MIXER_LIMITS.crossfadeMs,
  )
  const isAvailable = options.isAvailable ?? (() => true)
  const randomSeed = options.randomSeed ?? Math.random

  const target = mixerFromScene(scene)
  const headroom = headroomScale(target)

  const unavailable: UnavailableChannel[] = []
  const incoming: MixerChannel[] = []
  const seen = new Set<string>()
  for (const channel of target.channels) {
    if (!channel.on) continue
    if (seen.has(channel.sound)) continue
    seen.add(channel.sound)
    if (!isAvailable(channel.sound)) {
      unavailable.push({ sound: channel.sound, reason: 'generator-error' })
      continue
    }
    incoming.push({
      ...channel,
      seed: options.keepSeeds ? channel.seed : (channel.seed ?? nextSeed(randomSeed)),
    })
  }

  const currentBySound = new Map<string, MixerChannel>()
  for (const channel of current.channels) {
    if (channel.on) currentBySound.set(channel.sound, channel)
  }
  const incomingSounds = new Set(incoming.map((c) => c.sound))

  const stopping: ChannelStep[] = []
  for (const channel of currentBySound.values()) {
    if (incomingSounds.has(channel.sound)) continue
    stopping.push({
      sound: channel.sound,
      action: 'stop',
      fromGain: gainOf(channel, headroom),
      toGain: 0,
      rampMs: crossfadeMs,
      phase: 1,
    })
  }

  const starting: ChannelStep[] = []
  for (const channel of incoming) {
    const live = currentBySound.get(channel.sound)
    if (!live) {
      starting.push({
        sound: channel.sound,
        action: 'start',
        fromGain: 0,
        toGain: gainOf(channel, headroom),
        rampMs: Math.max(MIXER_LIMITS.minToggleRampMs, MIXER_LIMITS.startRampMs),
        pan: channel.pan,
        seed: channel.seed,
        phase: 2,
      })
      continue
    }
    const toGain = gainOf(channel, headroom)
    const fromGain = gainOf(live, headroom)
    const panChanged = (live.pan ?? 0) !== (channel.pan ?? 0)
    const seedChanged =
      live.seed !== undefined && channel.seed !== undefined && live.seed !== channel.seed
    if (Math.abs(toGain - fromGain) < 1e-4 && !panChanged && !seedChanged) continue
    starting.push({
      sound: channel.sound,
      action: 'ramp',
      fromGain,
      toGain,
      rampMs: Math.max(MIXER_LIMITS.minToggleRampMs, crossfadeMs),
      pan: channel.pan,
      seed: channel.seed,
      phase: 2,
    })
  }

  // A switch that would run more sources than the mixer allows is split:
  // fade the outgoing set out first, then fade the incoming set in. Two
  // phases cost one crossfade of latency and never drop a channel silently.
  const union = new Set([...currentBySound.keys(), ...incoming.map((c) => c.sound)])
  const phased = union.size > MIXER_LIMITS.maxChannels
  const steps = phased ? [...stopping, ...starting] : mergeCrossfade(stopping, starting)

  const master: MasterStep = {
    fromGain: volumeToGain(current.masterVolume),
    toGain: volumeToGain(target.masterVolume),
    rampMs: crossfadeMs,
  }

  const totalMs = Math.max(
    master.rampMs,
    ...steps.map((s) => s.rampMs * (phased && s.phase === 2 && stopping.length > 0 ? 2 : 1)),
    0,
  )

  return { steps, master, headroom, unavailable, phases: phased ? 2 : 1, totalMs }
}

/**
 * The mixer state the model holds once a transition finished: the target
 * scene's channels (without the ones this device cannot play), its master and
 * its ducking switch. Unavailable channels are omitted, so a later save does
 * not re-request a sound that just failed (AMB-100 rule 5).
 */
export function applySceneTransition(
  current: MixerState,
  scene: Scene,
  transition: SceneTransition,
): MixerState {
  const refused = new Set(transition.unavailable.map((u) => u.sound))
  const channels = scene.mixer.channels.filter((c) => !refused.has(c.sound)).map((c) => ({ ...c }))
  const bySound = new Map(current.channels.map((c) => [c.sound, c]))
  for (const step of transition.steps) {
    const channel = channels.find((c) => c.sound === step.sound)
    if (!channel) continue
    const previous = bySound.get(step.sound)
    if (step.seed !== undefined) channel.seed = step.seed
    else if (previous?.seed !== undefined) channel.seed = previous.seed
  }
  return {
    channels,
    masterVolume: scene.mixer.masterVolume,
    duckingEnabled: scene.mixer.duckingEnabled,
  }
}

/** Plans and applies one switch in a single call, for callers that only need the result. */
export function switchScene(
  current: MixerState,
  scene: Scene,
  options: ScenePlanOptions = {},
): { state: MixerState; transition: SceneTransition } {
  const transition = planSceneTransition(current, scene, options)
  return { state: applySceneTransition(current, scene, transition), transition }
}

/**
 * True when the plan changes nothing audible: same channels, same gains, same
 * master. The UI uses it to skip a pointless 400 ms fade when the user picks
 * the scene that is already playing.
 */
export function isNoopTransition(transition: SceneTransition): boolean {
  return (
    transition.steps.length === 0 &&
    Math.abs(transition.master.toGain - transition.master.fromGain) < 1e-4
  )
}

/** Linear gain for one channel: perceptual curve times the mix headroom. */
function gainOf(channel: MixerChannel, headroom: number): number {
  return volumeToGain(channel.volume) * headroom
}

/** Interleaves a crossfade so outgoing and incoming ramps start together. */
function mergeCrossfade(stopping: ChannelStep[], starting: ChannelStep[]): ChannelStep[] {
  const steps: ChannelStep[] = []
  const max = Math.max(stopping.length, starting.length)
  for (let i = 0; i < max; i++) {
    const stop = stopping[i]
    if (stop) steps.push(stop)
    const start = starting[i]
    if (start) steps.push({ ...start, phase: 1 })
  }
  return steps
}

function nextSeed(randomSeed: () => number): number {
  return Math.floor(randomSeed() * 0xffffffff) >>> 0
}
