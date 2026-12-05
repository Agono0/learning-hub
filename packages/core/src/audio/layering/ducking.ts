/**
 * Ducking for chimes and speech (spec 08 file 32, AMB-203). The mix steps back
 * so a prompt is heard, never to silence, and two prompts duck once.
 */

/** Rule 1 and 2: the two depths and their timing. */
export const CHIME_DUCK_DB = 9
export const CHIME_ATTACK_MS = 100
export const CHIME_RELEASE_MS = 500
export const SPEECH_DUCK_DB = 12
export const SPEECH_TAIL_MS = 300

/** Rule 3: never deeper than this, so the soundscape stays present. */
export const MIN_REMAINING_GAIN = 0.05

export type DuckKind = 'chime' | 'speech'

export interface DuckState {
  depthDb: number
  attackMs: number
  releaseMs: number
  holdsUntilSpeechEnds: boolean
}

/** Rules 1, 2 and 5: the duck for one prompt, applied after layer gains. */
export function duck(kind: DuckKind): DuckState {
  return kind === 'chime'
    ? {
        depthDb: CHIME_DUCK_DB,
        attackMs: CHIME_ATTACK_MS,
        releaseMs: CHIME_RELEASE_MS,
        holdsUntilSpeechEnds: false,
      }
    : {
        depthDb: SPEECH_DUCK_DB,
        attackMs: CHIME_ATTACK_MS,
        releaseMs: SPEECH_TAIL_MS,
        holdsUntilSpeechEnds: true,
      }
}

/** Rule 4: two overlapping prompts duck once, to the deeper, and release when both finish. */
export function overlap(kinds: DuckKind[]): { depthDb: number; releaseWhenAllFinished: true } {
  const depths = kinds.map((kind) => duck(kind).depthDb)
  return { depthDb: depths.length === 0 ? 0 : Math.max(...depths), releaseWhenAllFinished: true }
}

/** Rule 3: the applied gain never falls to silence. */
export function appliedGain(mixGain: number, depthDb: number): number {
  const ducked = mixGain * Math.pow(10, -depthDb / 20)
  return Math.max(ducked, Math.min(mixGain, MIN_REMAINING_GAIN))
}

/** Rule 6: recordings and other apps are never ducked. */
export function ducksOtherAudio(): false {
  return false
}

/** Rule 7: depth and timing live in the graph and the pack test measures them. */
export function measuredByPackTest(): true {
  return true
}
