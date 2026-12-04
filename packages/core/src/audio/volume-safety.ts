/**
 * Learning HUB: volume limits and hearing comfort (spec 08 file 24,
 * AMB-2400 to AMB-2406).
 *
 * Everything here is about the app's own output level. Nothing measures or
 * claims anything about a person's hearing. The system volume and the
 * headphones decide the real level, and the copy says so (AMB-2406).
 *
 * All rules are pure functions so the web engine, the tests and any future
 * shell share one definition.
 */
import { MIXER_LIMITS, volumeToGain, type MixerState } from './mixer'
import { safeChannelGain } from './safety'

// ---------------------------------------------------------------------------
// AMB-2400: a ceiling on the app's own output
// ---------------------------------------------------------------------------

/** Output levels as fractions of full scale (AMB-2400 rules 1 and 4). */
export const OUTPUT_CEILING = {
  /** Master gain cap, applied after mixing. Never adjustable upward. */
  masterGain: 0.7,
  /** The soft limiter keeps transients under this level. */
  limiterPeak: 0.9,
  /** Where the limiter's soft knee starts to bend the signal. */
  limiterKnee: 0.6,
} as const

/**
 * Soft knee limiter curve. Below the knee the signal passes unchanged. Above
 * it the curve bends smoothly (tanh) toward {@link OUTPUT_CEILING.limiterPeak}
 * and never reaches it, so a transient is rounded rather than clipped
 * (AMB-2400 rule 3). The slope is 1 at the knee, so there is no kink.
 */
export function softLimit(sample: number): number {
  const { limiterPeak: peak, limiterKnee: knee } = OUTPUT_CEILING
  const x = Math.abs(sample)
  if (x <= knee) return sample
  const limited = knee + (peak - knee) * Math.tanh((x - knee) / (peak - knee))
  return sample < 0 ? -limited : limited
}

/**
 * The most the master gain may be: the user can only go lower
 * (AMB-2400 rule 4). Non numbers read as silence.
 */
export function clampToCeiling(gain: number): number {
  if (!Number.isFinite(gain) || gain < 0) return 0
  return Math.min(gain, OUTPUT_CEILING.masterGain)
}

/**
 * The actual master gain the engine uses for a mixer, in full scale units:
 * the master curve times the mixer's own cap, then held under the ceiling.
 * The slider range maps onto 0 to this value, so "maximum" on the slider is
 * the ceiling or less (AMB-2400 UI: the slider maximum reflects the cap).
 */
export function effectiveMasterGain(masterVolume: number): number {
  return clampToCeiling(volumeToGain(masterVolume) * MIXER_LIMITS.masterGainCap)
}

// ---------------------------------------------------------------------------
// AMB-2401: sudden change protection
// ---------------------------------------------------------------------------

/** Ramp lengths in milliseconds (AMB-2401 rules 1, 3 and 6). */
export const RAMP_MS = {
  slider: 50,
  sceneSwitch: 400,
  resume: 400,
  start: 1000,
  stop: 1000,
  /** Longest overlap when a pack changes (rule 3). */
  packOverlap: 200,
  /** No ramp may be longer than this, so a quick mute is obeyed (rule 6). */
  max: 1000,
} as const

export type RampKind = 'slider' | 'sceneSwitch' | 'resume' | 'start' | 'stop'

export interface RampPlan {
  /** Gain the ramp starts from. */
  from: number
  /** Gain the ramp ends at. */
  to: number
  ms: number
}

/**
 * Plans one gain change. A start always fades in from silence, whatever the
 * saved gain is (rule 2). Any other change starts from the gain that is
 * playing right now, so an interrupted ramp never jumps back to the old
 * target (rule 7). Every ramp is capped at one second.
 */
export function planRamp(kind: RampKind, currentGain: number, targetGain: number): RampPlan {
  const from = kind === 'start' ? 0 : Math.max(0, currentGain)
  return {
    from,
    to: Math.max(0, targetGain),
    ms: Math.min(RAMP_MS[kind], RAMP_MS.max),
  }
}

/**
 * Gain after `elapsedMs` of a linear ramp. The UI slider shows the target,
 * the audio graph catches up, so the two can differ for a moment (rule 5).
 */
export function gainAt(plan: RampPlan, elapsedMs: number): number {
  if (plan.ms <= 0 || elapsedMs >= plan.ms) return plan.to
  if (elapsedMs <= 0) return plan.from
  return plan.from + (plan.to - plan.from) * (elapsedMs / plan.ms)
}

// ---------------------------------------------------------------------------
// AMB-2402: headphone and speaker profiles
// ---------------------------------------------------------------------------

export type OutputKind = 'headphones' | 'speakers' | 'unknown'

/** Stored slider volumes per output type. Local to one device, never synced. */
export interface OutputProfiles {
  headphones: number
  /** Null until speakers are first used (rule 2). */
  speakers: number | null
}

/** Speaker profile starts this many decibels lower (rule 2). */
export const SPEAKER_OFFSET_DB = -6

export function defaultOutputProfiles(headphones = 0.5): OutputProfiles {
  return { headphones: clampVolume(headphones), speakers: null }
}

/**
 * Master slider volume whose gain is the headphone gain lowered by `db`.
 * Gain is volume squared, so a drop of `db` decibels scales volume by half
 * that many decibels.
 */
export function volumeLoweredByDb(volume: number, db: number): number {
  return clampVolume(volume * Math.pow(10, db / 40))
}

/** Speaker volume, filling in the first-use default from headphones. */
export function speakerVolume(profiles: OutputProfiles): number {
  return profiles.speakers ?? volumeLoweredByDb(profiles.headphones, SPEAKER_OFFSET_DB)
}

/**
 * The slider volume for an output type. An output that cannot say what it is
 * gets the lower of the two, the safer default (rule 4). Both stay under the
 * ceiling because the slider itself is capped (rule 5).
 */
export function volumeForOutput(profiles: OutputProfiles, kind: OutputKind): number {
  const head = profiles.headphones
  const spk = speakerVolume(profiles)
  const value = kind === 'headphones' ? head : kind === 'speakers' ? spk : Math.min(head, spk)
  return Math.min(clampVolume(value), maxSliderVolume())
}

/**
 * Remembers a slider change for the active output. Unknown output does not
 * overwrite either profile: it was a temporary lower pick, and writing it
 * would silently change a profile the user never touched.
 */
export function rememberOutputVolume(
  profiles: OutputProfiles,
  kind: OutputKind,
  volume: number,
): OutputProfiles {
  const v = Math.min(clampVolume(volume), maxSliderVolume())
  if (kind === 'headphones') return { ...profiles, headphones: v }
  if (kind === 'speakers') return { ...profiles, speakers: v }
  return profiles
}

/** Reads stored profiles, tolerating corrupt payloads. */
export function parseOutputProfiles(raw: string | null): OutputProfiles {
  if (!raw) return defaultOutputProfiles()
  try {
    const p = JSON.parse(raw) as Partial<OutputProfiles>
    const head = typeof p.headphones === 'number' ? p.headphones : 0.5
    const spk = typeof p.speakers === 'number' ? clampVolume(p.speakers) : null
    return { headphones: clampVolume(head), speakers: spk }
  } catch {
    return defaultOutputProfiles()
  }
}

/**
 * Best guess of the output type from a device label. Labels are blank until
 * a browser grants media permission, and then unknown stays unknown (rule 4).
 */
export function classifyOutputLabel(label: string | null | undefined): OutputKind {
  const text = (label ?? '').toLowerCase()
  if (!text) return 'unknown'
  if (/head(phone|set)|earbud|earphone|airpod|buds|bluetooth|bt\b|عماعة|سماعة/.test(text))
    return 'headphones'
  if (/speaker|built-in|builtin|internal|display|hdmi|مكبر/.test(text)) return 'speakers'
  return 'unknown'
}

// ---------------------------------------------------------------------------
// AMB-2403: telling the user what is loud
// ---------------------------------------------------------------------------

/**
 * Slider position (stored volume) of the "loud" marker. The spec writes this
 * as master gain 0.5. The slider here holds a perceptual volume under a 0.8
 * cap, so a gain of 0.5 would sit past the end of the track. The marker is
 * placed at the middle of the slider, which is the same idea at a usable
 * place. Decision recorded in the PR.
 */
export const LOUD_MARKER_VOLUME = 0.5

export interface LoudMarker {
  /** Marker position as a fraction of the slider track, 0 to 1. */
  position: number
  /** True when the current value is above the marker. */
  above: boolean
  visible: boolean
}

/**
 * Marker for the master slider. Hidden when the system volume is known to be
 * low (the marker would mislead). It never snaps or blocks the slider.
 */
export function loudMarker(volume: number, opts: { systemQuiet?: boolean } = {}): LoudMarker {
  const max = maxSliderVolume()
  return {
    position: Math.min(LOUD_MARKER_VOLUME / max, 1),
    above: volume > LOUD_MARKER_VOLUME,
    visible: !opts.systemQuiet,
  }
}

/** Largest slider value: the mixer's own master cap. */
export function maxSliderVolume(): number {
  return MIXER_LIMITS.masterGainCap
}

// ---------------------------------------------------------------------------
// AMB-2405: measuring output for the test suite
// ---------------------------------------------------------------------------

/** Peak and RMS limits for every bundled mix (AMB-2405 rule 2). */
export const MEASURE_LIMITS = { peak: 0.9, rms: 0.35, regressionDb: 1 } as const

export interface LevelReading {
  peak: number
  rms: number
}

/** Peak and RMS of one buffer. */
export function measureLevel(samples: ArrayLike<number>): LevelReading {
  let peak = 0
  let sum = 0
  for (let i = 0; i < samples.length; i++) {
    const v = Math.abs(samples[i]!)
    if (v > peak) peak = v
    sum += v * v
  }
  return { peak, rms: samples.length ? Math.sqrt(sum / samples.length) : 0 }
}

/**
 * Mixes rendered loops the way the engine does: each channel at its safe
 * gain, summed on a bus scaled by master curve and headroom, then held by
 * the ceiling and the soft limiter. `render` supplies one loop per channel.
 */
export function mixDown(
  state: MixerState,
  render: (sound: string, seed: number | undefined) => Float32Array,
  headroom: number,
): Float32Array {
  const live = state.channels.filter((c) => c.on)
  const length = live.reduce((n, c) => Math.max(n, render(c.sound, c.seed).length), 0)
  const out = new Float32Array(length)
  const bus = effectiveMasterGain(state.masterVolume) * headroom
  for (const c of live) {
    const buf = render(c.sound, c.seed)
    const g = safeChannelGain(c) * bus
    for (let i = 0; i < buf.length; i++) out[i]! += buf[i]! * g
  }
  for (let i = 0; i < out.length; i++) out[i] = softLimit(out[i]!)
  return out
}

/** Decibel change from `before` to `after` (positive means louder). */
export function levelChangeDb(before: number, after: number): number {
  if (before <= 0) return after > 0 ? Infinity : 0
  return 20 * Math.log10(Math.max(after, 1e-9) / before)
}

// ---------------------------------------------------------------------------
// AMB-2406: what the app does not claim about hearing
// ---------------------------------------------------------------------------

/** Catalog keys for the volume copy, checked by the wording test. */
export const VOLUME_COPY_KEYS = [
  'audio.volume.loud',
  'audio.volume.loudValue',
  'audio.volume.quietValue',
  'audio.volume.profileHeadphones',
  'audio.volume.profileSpeakers',
  'audio.volume.profileUnknown',
  'audio.volume.limitNote',
] as const

/** Words the volume copy must never use (AMB-2406 rules 1, 3, 4 and 7). */
export const VOLUME_COPY_BANNED =
  /hearing (loss|damage|safe|protect)|protect|safe|safety|damage|harm|danger|healthy|medical|decibel|\bdb\b|audiolog|audiogram|should|recommend|limit your|hours|minutes/i

function clampVolume(v: number): number {
  if (!Number.isFinite(v)) return 0
  return Math.max(0, Math.min(1, v))
}
