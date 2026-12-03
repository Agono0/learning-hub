/**
 * Audio rules for a sound pack (spec 08 file 35, AMB-3301). Sample rate, loops,
 * loudness, transients, size, clean files, and a named refusal.
 */

/** Rule 1: the two sample rates a layer may use. */
export const SAMPLE_RATES = [44100, 48000] as const

/** Rule 4: a layer may not jump louder than this over the rest. */
export const MAX_TRANSIENT_DB = 6

/**
 * Rule 5: the download cap for a pack. 8 MB, because that is the cap the import
 * path enforces (`PACK_MAX_BYTES`, packages/core/src/audio/packs.ts:25, AMB-1904
 * rule 1): a review cap set above the only gate that admits a pack binds nothing.
 */
export const PACK_DOWNLOAD_CAP_MB = 8

/** Rule 2: the render used to check a loop for a click or a gap. */
export const LOOP_RENDER_SECONDS = 30

export interface AudioLayerCheck {
  sampleRate: number
  channels: 1 | 2
  clipping: boolean
  loopClick: boolean
  loopGap: boolean
  loudnessLufs: number
  referenceRangeLufs: [number, number]
  transientDb: number
  hasMetadata: boolean
}

/** Rules 1, 2, 3, 4 and 6: every audio check, each named. */
export function audioFailures(layer: AudioLayerCheck): string[] {
  const failures: string[] = []
  if (!(SAMPLE_RATES as readonly number[]).includes(layer.sampleRate)) failures.push('sample rate')
  if (layer.clipping) failures.push('clipping')
  if (layer.loopClick) failures.push('loop click')
  if (layer.loopGap) failures.push('loop gap')
  const [low, high] = layer.referenceRangeLufs
  if (layer.loudnessLufs < low || layer.loudnessLufs > high) failures.push('loudness out of range')
  if (layer.transientDb > MAX_TRANSIENT_DB) failures.push('transient over 6 dB')
  if (layer.hasMetadata) failures.push('embedded metadata')
  return failures
}

/** Rule 5: size refusal states the size. */
export function sizeRefusal(sizeMb: number): string | null {
  if (sizeMb <= PACK_DOWNLOAD_CAP_MB) return null
  return `Pack is ${sizeMb} MB, over the ${PACK_DOWNLOAD_CAP_MB} MB cap.`
}

/** Rule 7: a failing pack is refused with the failing check named, never fixed silently. */
export function reviewOutcome(failures: string[]): {
  accepted: boolean
  named: string[]
  fixedSilently: false
} {
  return { accepted: failures.length === 0, named: failures, fixedSilently: false }
}
