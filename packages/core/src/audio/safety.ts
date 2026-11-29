/**
 * Learning HUB — Tonal and binaural channel safety rules (AMB-105, AMB-060).
 *
 * Channels in the tonal family (the 40 Hz / 10 Hz / 6 Hz presets) get a lower
 * volume cap than texture channels, a plain-language disclosure, and a master
 * volume interaction rule. All rules are enforced here as pure functions so
 * that presets, imports and scene files cannot bypass them — the cap is a
 * property of the model, not of any one UI (AMB-105 acceptance: "Caps cannot
 * be exceeded by presets or imports").
 *
 * Health-claim discipline (rule 5): the strings below describe what the
 * channels are and that they are not a medical treatment. No string anywhere
 * in this module suggests a frequency for a symptom.
 */
import { MixerState, clampMasterVolume, volumeToGain, type MixerChannel } from './mixer'

/** Maximum stored volume for tonal channels, relative to the normal 0..1 range. */
export const TONAL_VOLUME_CAP = 0.4

/**
 * Master volume above which tonal channels refuse to play; the app lowers
 * the master and says so (AMB-105 rule 4).
 */
export const TONAL_MASTER_THRESHOLD = 0.7

/** Sound ids that belong to the tonal family. Kept in sync with the registry. */
export const TONAL_SOUND_IDS = new Set([
  'gamma_focus_40hz',
  'alpha_flow_10hz',
  'theta_meditation_6hz',
])

/** Message catalog keys for the tonal disclosure (rendered by the UI). */
export const TONAL_DISCLOSURE_KEYS = {
  /** One sentence explaining the intended effect. */
  effect: 'audio.tonal.effect',
  /** One sentence stating it is not a medical treatment. */
  notMedical: 'audio.tonal.notMedical',
  /** Note that headphones are needed for the binaural effect. */
  headphones: 'audio.tonal.headphones',
  /** Label used on speakers, where the channel stays playable (rule 3). */
  headphonesRecommended: 'audio.tonal.headphonesRecommended',
} as const

/** True when the sound id is a tonal/binaural channel. */
export function isTonalSound(sound: string): boolean {
  return TONAL_SOUND_IDS.has(sound)
}

/**
 * Clamps one channel's volume to the tonal cap when applicable. Applied on
 * every write path — manual edits, presets and scene imports alike.
 */
export function applySafetyCaps(channel: MixerChannel): MixerChannel {
  if (!isTonalSound(channel.sound)) return channel
  return { ...channel, volume: Math.min(channel.volume, TONAL_VOLUME_CAP) }
}

/** Applies tonal caps to every channel in a mixer state. */
export function applySafetyCapsToMixer(state: MixerState): MixerState {
  return { ...state, channels: state.channels.map(applySafetyCaps) }
}

export interface MasterAdjustment {
  state: MixerState
  /** True when the master was lowered because of the tonal rule. */
  lowered: boolean
}

/**
 * Enforces AMB-105 rule 4: tonal channels never play while the master volume
 * is above 0.7. Instead of muting them, the master is lowered to the
 * threshold and the caller is told (`lowered`) so the UI can explain.
 */
export function enforceTonalMasterRule(state: MixerState): MasterAdjustment {
  const hasActiveTonal = state.channels.some((c) => c.on && isTonalSound(c.sound))
  if (!hasActiveTonal || state.masterVolume <= TONAL_MASTER_THRESHOLD) {
    return { state, lowered: false }
  }
  return {
    state: { ...state, masterVolume: clampMasterVolume(TONAL_MASTER_THRESHOLD) },
    lowered: true,
  }
}

/**
 * Effective gain of a channel after every safety rule, for level meters and
 * the peak estimator. Tonal channels report their capped gain.
 */
export function safeChannelGain(channel: MixerChannel): number {
  return volumeToGain(applySafetyCaps(channel).volume)
}
