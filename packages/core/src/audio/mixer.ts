/**
 * Learning HUB — Multi-channel ambient sound mixer model (AMB-020, AMB-100).
 *
 * Pure, framework-free model of the mixer: channel state, gain staging,
 * volume caps and the rules for adding, removing and toggling channels.
 * The Web Audio wiring in `apps/web/src/lib/audio-graph.ts` consumes this
 * model; keeping the rules here makes them unit-testable without a browser.
 *
 * Invariants (from the spec):
 * - Channel volume is stored 0..1 and mapped through a perceptual curve
 *   (square), so half slider travel sounds about half as loud (AMB-100.2).
 * - Master gain never exceeds MASTER_GAIN_CAP (0.8) and the combined peak is
 *   estimated so eight full-volume channels cannot clip (AMB-100 rule 2).
 * - Every toggle or volume change ramps; a hard cut is never produced by this
 *   model (AMB-100 rule 3). Ramp durations live here so UI and engine agree.
 * - At most MAX_CHANNELS (8) channels play at once; adding a ninth is a
 *   decision the user makes, modelled as a replace suggestion (AMB-100 rule 7).
 * - Each channel carries its own random seed; by default a scene re-seeds its
 *   channels per session so loops do not audibly repeat (AMB-100 rule 4).
 */

/** Hard limits shared by the model, the engine and the UI. */
export const MIXER_LIMITS = {
  /** Maximum simultaneously playing channels (AMB-020 acceptance). */
  maxChannels: 8,
  /** Master gain ceiling as a fraction of full scale (AMB-100 rule 2). */
  masterGainCap: 0.8,
  /** Minimum gain ramp for any on/off toggle, in milliseconds (rule 3). */
  minToggleRampMs: 80,
  /** Mixer preset / scene switch crossfade, in milliseconds (AMB-103 rule 3). */
  crossfadeMs: 400,
  /** Resume-from-interruption ramp, in milliseconds (AMB-104 rule 4). */
  resumeRampMs: 400,
  /** Start ramp applied when playback begins from silence. */
  startRampMs: 1000,
} as const

/** One mixer channel inside a scene document (AMB-100 data model). */
export interface MixerChannel {
  /** Sound id from the generator registry (`SoundGeneratorId`). */
  sound: string
  /** User-facing volume 0..1 before the perceptual curve. */
  volume: number
  /** Whether the channel is switched on. */
  on: boolean
  /** Optional constant-power pan, -1 (left)..1 (right); off by default. */
  pan?: number
  /**
   * Seed for the generator. Re-randomized per session by default
   * (`reseedChannels`) so restored scenes do not audibly loop.
   */
  seed?: number
}

/** Full mixer state as embedded in a scene document. */
export interface MixerState {
  channels: MixerChannel[]
  /** Master volume 0..1 before the perceptual curve. */
  masterVolume: number
  /** Speech ducking switch (AMB-106); a scene-level convenience copy. */
  duckingEnabled: boolean
}

/**
 * Rule 6: constant power pan gains for a pan position from -1 (left) to 1
 * (right). The two gains always satisfy left^2 + right^2 = 1, so moving a
 * channel across the stereo field keeps its loudness instead of dipping in
 * the middle the way a linear pan does.
 */
export function panGains(pan: number): { left: number; right: number } {
  const position = Number.isFinite(pan) ? Math.max(-1, Math.min(1, pan)) : 0
  const angle = ((position + 1) / 2) * (Math.PI / 2)
  return { left: Math.cos(angle), right: Math.sin(angle) }
}

/** Reason a channel cannot start playing (AMB-100 rule 5). */
export interface ChannelFailure {
  sound: string
  reason: 'unsupported-context' | 'missing-pack' | 'node-budget' | 'generator-error'
}

/**
 * Maps a stored 0..1 volume to a linear gain using the perceptual square
 * curve. At 0.5 the gain is 0.25, which reads as roughly half loudness.
 */
export function volumeToGain(volume: number): number {
  const v = clamp01(volume)
  return v * v
}

/** Inverse of {@link volumeToGain}, for displaying an existing gain. */
export function gainToVolume(gain: number): number {
  return Math.sqrt(clamp01(gain))
}

/** Clamps a channel volume into 0..1. */
export function clampChannelVolume(volume: number): number {
  return clamp01(volume)
}

/** Clamps master volume to the 0.8 full-scale cap (AMB-100 rule 2). */
export function clampMasterVolume(volume: number): number {
  return Math.min(clamp01(volume), MIXER_LIMITS.masterGainCap)
}

/**
 * Creates an empty mixer with safe defaults. Master starts at 0 because
 * audio only ever fades in after a user gesture (AMB-104 rule 1).
 */
export function createMixerState(): MixerState {
  return { channels: [], masterVolume: 0, duckingEnabled: true }
}

/**
 * Outcome of trying to add a channel: either the new state, or — when the
 * mixer is full — the question of which channel to replace (AMB-100 rule 7).
 */
export type AddChannelResult =
  | { kind: 'added'; state: MixerState }
  | { kind: 'replace-required'; state: MixerState; candidates: string[] }

/**
 * Adds a channel. When the mixer already runs MAX_CHANNELS, no channel is
 * dropped silently: the caller gets the list of playing sounds and must ask
 * the user which one to replace, then call {@link replaceChannel}.
 */
export function addChannel(
  state: MixerState,
  channel: MixerChannel,
  randomSeed?: () => number,
): AddChannelResult {
  const normalized = normalizeChannel(channel, randomSeed)
  const existing = state.channels.findIndex((c) => c.sound === normalized.sound)
  if (existing >= 0) {
    // Re-adding an existing sound replaces its settings in place; the count
    // does not change, so the channel cap is unaffected.
    const channels = state.channels.slice()
    channels[existing] = normalized
    return { kind: 'added', state: { ...state, channels } }
  }
  if (state.channels.length >= MIXER_LIMITS.maxChannels) {
    return {
      kind: 'replace-required',
      state,
      candidates: state.channels.map((c) => c.sound),
    }
  }
  return { kind: 'added', state: { ...state, channels: [...state.channels, normalized] } }
}

/** Replaces one channel with another after a `replace-required` outcome. */
export function replaceChannel(
  state: MixerState,
  oldSound: string,
  channel: MixerChannel,
  randomSeed?: () => number,
): MixerState {
  const normalized = normalizeChannel(channel, randomSeed)
  const index = state.channels.findIndex((c) => c.sound === oldSound)
  if (index < 0) {
    const result = addChannel(state, normalized, randomSeed)
    return result.state
  }
  const channels = state.channels.slice()
  channels[index] = normalized
  return { ...state, channels }
}

/** Removes a channel by sound id. Unknown ids are a no-op. */
export function removeChannel(state: MixerState, sound: string): MixerState {
  return { ...state, channels: state.channels.filter((c) => c.sound !== sound) }
}

/** Resets every channel (the mixer's "Reset all" action, AMB-020.1). */
export function resetChannels(state: MixerState): MixerState {
  return { ...state, channels: [] }
}

/**
 * Toggles a channel. The engine must ramp the gain over at least
 * MIN_TOGGLE_RAMP_MS; this model only flips the flag.
 */
export function toggleChannel(state: MixerState, sound: string, on: boolean): MixerState {
  return updateChannel(state, sound, (c) => ({ ...c, on }))
}

/** Sets a channel's stored volume (clamped 0..1). */
export function setChannelVolume(state: MixerState, sound: string, volume: number): MixerState {
  return updateChannel(state, sound, (c) => ({ ...c, volume: clampChannelVolume(volume) }))
}

/** Sets the master volume, capped at 0.8 full scale. */
export function setMasterVolume(state: MixerState, volume: number): MixerState {
  return { ...state, masterVolume: clampMasterVolume(volume) }
}

/**
 * Re-randomizes every channel seed (the default on session start, AMB-100
 * rule 4). A scene that opts into stable playback passes `keepSeeds: true`
 * and is returned unchanged.
 */
export function reseedChannels(
  state: MixerState,
  randomSeed: () => number,
  keepSeeds = false,
): MixerState {
  if (keepSeeds) return state
  return {
    ...state,
    channels: state.channels.map((c) => ({ ...c, seed: nextSeed(randomSeed) })),
  }
}

/**
 * Worst-case output peak estimate: the sum of all playing channel gains times
 * the master gain. Summing (not RMS) is the conservative bound, so keeping
 * this value at or below 1 guarantees no clipping even if every channel
 * peaks at the same instant. Engine code asserts this on every change.
 */
export function estimatePeakGain(state: MixerState): number {
  const channelSum = state.channels
    .filter((c) => c.on)
    .reduce((sum, c) => sum + volumeToGain(c.volume), 0)
  return channelSum * volumeToGain(state.masterVolume)
}

/**
 * Returns the per-channel gain scale factor that keeps {@link estimatePeakGain}
 * at or below 1. Returns 1 when nothing needs scaling. The engine applies
 * this as a limiter pre-gain; with the catalog's quiet default volumes it is
 * almost always 1, but a scene file can crank all eight channels to 1.
 */
export function headroomScale(state: MixerState): number {
  const peak = estimatePeakGain(state)
  if (peak <= 1) return 1
  return 1 / peak
}

function updateChannel(
  state: MixerState,
  sound: string,
  update: (channel: MixerChannel) => MixerChannel,
): MixerState {
  return {
    ...state,
    channels: state.channels.map((c) => (c.sound === sound ? update(c) : c)),
  }
}

function normalizeChannel(channel: MixerChannel, randomSeed?: () => number): MixerChannel {
  return {
    ...channel,
    volume: clampChannelVolume(channel.volume),
    pan: channel.pan === undefined ? undefined : Math.max(-1, Math.min(1, channel.pan)),
    seed: channel.seed ?? (randomSeed ? nextSeed(randomSeed) : undefined),
  }
}

function nextSeed(randomSeed: () => number): number {
  // Keep seeds in uint32 space; mulberry32 accepts any 32-bit value.
  return Math.floor(randomSeed() * 0xffffffff) >>> 0
}

function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0
  return Math.max(0, Math.min(1, value))
}
