/**
 * Learning HUB — Circadian & Passive Learning Core Domain.
 *
 * Implements:
 * 1. Auditory Spaced Repetition pacing: dynamic recall pause based on FSRS stability.
 * 2. Targeted Memory Reactivation (TMR): nocturnal acoustic earcon signatures (Rasch & Born 2007; Oudiette & Paller 2013).
 * 3. Procedural Binaural Beat calculations (40Hz Gamma, 10Hz Alpha, 2.5Hz Delta; Herrmann 2001).
 * 4. Ambient Glance & In-Context Glossing helpers (Krashen i+1, Bakker 2016).
 */
import { z } from 'zod'
import { normalizeForSearch } from '../i18n/normalize'

// ─── Auditory Spaced Repetition Pacing ───────────────────────────────────────

/**
 * Calculates the optimal silent recall pause duration before an answer is spoken.
 * Scales logarithmically with FSRS stability (S in days).
 *
 * Short stabilities (< 1 day) get ~2.5s (rapid retrieval / reflex).
 * Mature stabilities (S > 30 days) get up to 8.0s (deliberate retrieval).
 *
 * @param stability FSRS stability S in days (non-negative)
 * @param priorLatencyMs Optional prior measured latency for calibration
 * @returns Silent pause duration in milliseconds
 */
export function calculateAudioRecallPauseMs(stability: number, priorLatencyMs?: number): number {
  const safeS = Math.max(0, Number.isFinite(stability) ? stability : 0)
  // Base logarithmic scaling in seconds: 1.5 + 0.8 * ln(1 + S)
  let pauseSec = 1.5 + 0.8 * Math.log(1 + safeS)

  // Blend with prior measured latency if available (30% weight)
  if (priorLatencyMs && priorLatencyMs > 500 && priorLatencyMs < 20000) {
    const priorSec = priorLatencyMs / 1000
    pauseSec = pauseSec * 0.7 + priorSec * 0.3
  }

  // Strict physiological bounds: 2.5s to 8.0s
  const clampedSec = Math.max(2.5, Math.min(8.0, pauseSec))
  return Math.round(clampedSec * 1000)
}

// ─── Targeted Memory Reactivation (TMR) Acoustic Signatures ─────────────────

/**
 * The one harmonic vocabulary both TMR surfaces share (spec 46.03 gap): the earcon
 * generator and the tonight-plan builder used to carry two different lists, so one card
 * could sound one way on the plan screen and another way in the night player.
 */
export const HARMONIC_TYPES = [
  'major_triad',
  'minor_triad',
  'perfect_fifth',
  'octave',
  'octave_bloom',
  'subharmonic',
] as const
export type HarmonicType = (typeof HARMONIC_TYPES)[number]

/**
 * Picks the harmonic type deterministically from the card id, so a card has ONE type
 * everywhere it is played. Negative and fractional ids are folded first: an unguarded
 * index would run off the table.
 */
export function deriveHarmonicType(cardId: number): HarmonicType {
  const seed = Math.abs(Math.trunc(Number.isFinite(cardId) ? cardId : 0))
  return HARMONIC_TYPES[seed % HARMONIC_TYPES.length]!
}

export const tmrEarconSchema = z.object({
  cardId: z.number().int().positive(),
  baseFrequency: z.number().min(120).max(880), // Harmonious vocal/earcon range
  harmonicType: z.enum(HARMONIC_TYPES),
  durationMs: z.number().int().min(150).max(600).default(250),
  targetSleepStage: z.enum(['sws_nrem', 'rem', 'nap']).default('sws_nrem'),
  maxDbSpl: z.number().max(35).default(32), // Safe sub-awakening decibel ceiling
})
export type TmrEarcon = z.infer<typeof tmrEarconSchema>

/**
 * Procedurally generates a deterministic, unique harmonic earcon signature
 * for a card based on its ID.
 */
export function generateTmrEarcon(cardId: number): TmrEarcon {
  // Deterministic pentatonic scale base notes (Hz)
  const PENTATONIC_FREQS = [220.0, 246.94, 277.18, 329.63, 369.99, 440.0, 493.88, 554.37]

  // Non-negative integer seed: a negative/fractional id would index past the tables.
  const seed = Math.abs(Math.trunc(Number.isFinite(cardId) ? cardId : 0))
  const baseFreq = PENTATONIC_FREQS[seed % PENTATONIC_FREQS.length]!
  // Same derivation the tonight-plan builder uses, so one card has one type.
  const harmonicType = deriveHarmonicType(cardId)

  return {
    cardId,
    baseFrequency: Math.round(baseFreq * 100) / 100,
    harmonicType,
    durationMs: 250,
    targetSleepStage: 'sws_nrem',
    maxDbSpl: 32,
  }
}

/**
 * Frequency ratios (just intonation) of each earcon harmonic relative to its base
 * note: major triad 4:5:6, minor triad 10:12:15, perfect fifth 2:3, octave 1:2.
 */
export const EARCON_HARMONIC_RATIOS: Record<HarmonicType, readonly number[]> = {
  major_triad: [1, 1.25, 1.5],
  minor_triad: [1, 1.2, 1.5],
  perfect_fifth: [1, 1.5],
  octave: [1, 2],
  // The two the plan vocabulary added: a fifth and an octave together, and a
  // half-frequency undertone. Both stay inside the earcon's 120-880 Hz band.
  octave_bloom: [1, 1.5, 2],
  subharmonic: [1, 0.5],
}

/**
 * The partial frequencies (Hz) to synthesise for an earcon — one oscillator each.
 * Distinct harmonic shapes are what make cues discriminable from one another, so
 * the player must honour `harmonicType` rather than always adding a fifth.
 */
export function earconPartials(
  earcon: Pick<TmrEarcon, 'baseFrequency' | 'harmonicType'>,
): number[] {
  const ratios = EARCON_HARMONIC_RATIOS[earcon.harmonicType] ?? EARCON_HARMONIC_RATIOS.perfect_fifth
  return ratios.map((r) => Math.round(earcon.baseFrequency * r * 100) / 100)
}

/**
 * Peak gain of one night earcon, derived from the profile's acoustic ceiling (spec 46.03 MTC-306).
 *
 * The night player used to multiply every earcon by a fixed 0.04 whatever the learner's profile said,
 * so a profile set to the quiet end of the range still played at the mid level. The mapping is linear
 * over the profile's own band, 25 to 42 dBA, onto 0.02 to 0.08 peak gain: 0.04 sits at the midpoint,
 * which is why an unset or missing profile keeps the level it always had. A level outside the band is
 * clamped, not trusted, and a non-number falls back to the default.
 */
export const EARCON_GAIN_MIN = 0.02
export const EARCON_GAIN_MAX = 0.08
export const EARCON_GAIN_DEFAULT = 0.04
export const ACOUSTIC_PROFILE_DBA_MIN = 25
export const ACOUSTIC_PROFILE_DBA_MAX = 42

export function earconGainForAcousticLevel(maxAcousticDba?: number | null): number {
  if (typeof maxAcousticDba !== 'number' || !Number.isFinite(maxAcousticDba)) {
    return EARCON_GAIN_DEFAULT
  }
  const clamped = Math.min(
    ACOUSTIC_PROFILE_DBA_MAX,
    Math.max(ACOUSTIC_PROFILE_DBA_MIN, maxAcousticDba),
  )
  const span = ACOUSTIC_PROFILE_DBA_MAX - ACOUSTIC_PROFILE_DBA_MIN
  const t = (clamped - ACOUSTIC_PROFILE_DBA_MIN) / span
  return Math.round((EARCON_GAIN_MIN + t * (EARCON_GAIN_MAX - EARCON_GAIN_MIN)) * 1000) / 1000
}

/** Minimum / maximum silence between sleep cues (ms) — the 20–40 s TMR protocol. */
export const TMR_CUE_GAP_MS = { min: 20_000, max: 40_000 } as const

/**
 * Randomised gap before the next sleep cue, uniform in [20 s, 40 s]. Jitter keeps
 * cues from forming a predictable rhythm the sleeper habituates (or wakes) to.
 * @param rng uniform [0, 1) source — injectable for deterministic tests.
 */
export function nextTmrCueDelayMs(rng: () => number = Math.random): number {
  const u = Math.min(1, Math.max(0, rng()))
  return Math.round(TMR_CUE_GAP_MS.min + u * (TMR_CUE_GAP_MS.max - TMR_CUE_GAP_MS.min))
}

// ─── Procedural Binaural Beat Frequencies ───────────────────────────────────

export type BinauralMode = 'gamma_40hz' | 'alpha_10hz' | 'delta_2hz' | 'none'

export const BINAURAL_PRESETS: Record<
  BinauralMode,
  { carrierFreq: number; beatDelta: number; name: string }
> = {
  gamma_40hz: { carrierFreq: 200, beatDelta: 40.0, name: '40Hz Gamma Focus' },
  alpha_10hz: { carrierFreq: 210, beatDelta: 10.0, name: '10Hz Alpha Flow' },
  delta_2hz: { carrierFreq: 100, beatDelta: 2.5, name: '2.5Hz Delta Sleep' },
  none: { carrierFreq: 0, beatDelta: 0, name: 'None' },
}

export interface BinauralChannelFrequencies {
  carrierLeft: number
  carrierRight: number
  beatDelta: number
  mode: BinauralMode
}

/**
 * Computes stereophonic carrier frequencies for binaural entrainment.
 * - 40Hz Gamma: Focus / Active retrieval binding (carrier ~200Hz)
 * - 10Hz Alpha: Flow / Ambient calm alertness (carrier ~210Hz)
 * - 2.5Hz Delta: Nocturnal wind-down / Sleep consolidation (carrier ~100Hz)
 */
export function getBinauralFrequencies(mode: BinauralMode): BinauralChannelFrequencies {
  switch (mode) {
    case 'gamma_40hz':
      return { carrierLeft: 200, carrierRight: 240, beatDelta: 40.0, mode }
    case 'alpha_10hz':
      return { carrierLeft: 210, carrierRight: 220, beatDelta: 10.0, mode }
    case 'delta_2hz':
      return { carrierLeft: 100, carrierRight: 102.5, beatDelta: 2.5, mode }
    case 'none':
    default:
      return { carrierLeft: 0, carrierRight: 0, beatDelta: 0, mode: 'none' }
  }
}

// ─── Hands-Free Commute Input Schemas ────────────────────────────────────────

export const handsFreeGradeEventSchema = z.object({
  cardId: z.number().int().positive(),
  // `manual_tap` = an on-screen grade button (the common case when the screen is on).
  inputType: z.enum([
    'voice_speech',
    'earbud_media_key',
    'accelerometer_tilt',
    'auto_timeout',
    'manual_tap',
  ]),
  grade: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  latencyMs: z.number().nonnegative(),
  timestamp: z.string(),
})
export type HandsFreeGradeEvent = z.infer<typeof handsFreeGradeEventSchema>

export const circadianAudioSessionPayloadSchema = z.object({
  sessionMode: z.enum(['commute', 'sleep_tmr', 'wind_down']),
  deckId: z.number().int().positive().optional(),
  cardsReviewed: z.number().int().nonnegative(),
  durationSeconds: z.number().int().nonnegative(),
  binauralMode: z.enum(['gamma_40hz', 'alpha_10hz', 'delta_2hz', 'none']).default('none'),
  handsFreeInputs: z.array(handsFreeGradeEventSchema).default([]),
  /**
   * One id per POST, minted by the client and reused when it resends that same POST. A partial
   * flush and the tail of a round are different POSTs and carry different ids. Optional, so a
   * client that sends none behaves as before.
   */
  requestId: z.string().min(8).max(64).optional(),
})
export type CircadianAudioSessionPayload = z.infer<typeof circadianAudioSessionPayloadSchema>

// ─── Ambient Glossing & Krashen i+1 Helpers ─────────────────────────────────

export interface GlossToken {
  word: string
  normalized: string
  isKnown: boolean
  cardId?: number
  definition?: string
}

/**
 * Identifies unknown/target vocabulary in a text snippet against a set of known lemmas,
 * returning tokens flagged for peripheral inline glossing.
 */
export function extractIncidentalGlossTokens(
  text: string,
  targetVocabMap: Map<string, { cardId: number; definition: string }>,
): GlossToken[] {
  // The capture group keeps separators as their own tokens (so the text can be
  // re-rendered verbatim); split also emits '' between adjacent separators — drop those.
  // Arabic punctuation is a separator too: without it, "كتاب،" arrives with the comma
  // attached and never matches the card front "كتاب" (MTC-701).
  const words = text.split(GLOSS_SEPARATOR_PATTERN).filter((t) => t !== '')
  return words.map((token) => {
    const clean = normalizeGlossWord(token)
    const target = targetVocabMap.get(clean)
    if (target) {
      return {
        word: token,
        normalized: clean,
        isKnown: false,
        cardId: target.cardId,
        definition: target.definition,
      }
    }
    return {
      word: token,
      normalized: clean,
      isKnown: true,
    }
  })
}

/** Whitespace runs plus Latin and Arabic sentence punctuation, kept as tokens. */
const GLOSS_SEPARATOR_PATTERN = /(\s+|[.,!?;:()[\]{}"]|[\u060C\u061B\u061F\u00AB\u00BB])/

/**
 * Normalize one token or card front for gloss lookup (MTC-701 rule 5).
 *
 * Uses the shared search normalizer, so a vocalised word in the text matches an
 * unvocalised card front: Arabic harakat, tatweel and alef variants are folded, and
 * Latin accents drop. The same function normalizes both sides of the lookup, so the
 * map key and the token can never disagree.
 */
export function normalizeGlossWord(token: string): string {
  return normalizeForSearch(token)
}

/** How many cards the reader's gloss list considers (MTC-701 rule 2). */
export const INCIDENTAL_GLOSS_CARD_LIMIT = 200

/** A card front must be longer than this to gloss a word (MTC-701 rule 1). */
export const INCIDENTAL_GLOSS_MIN_FRONT_LENGTH = 3

export interface IncidentalGlossVocabulary {
  /** Normalized single-word front → card id and back text. */
  map: Map<string, { cardId: number; definition: string }>
  /** How many cards the map was built from (never more than the limit). */
  consideredCards: number
  /** True when the card list was longer than the limit, so the list is partial. */
  truncated: boolean
}

/**
 * Build the reader's incidental gloss vocabulary from a card list.
 *
 * Only the first `limit` cards are considered, and only a single-word front longer
 * than two characters with a non-empty back can gloss anything. A phrase front
 * never matches, because tokens are single words (MTC-701 rules 1 to 4). The
 * returned `truncated` flag is what lets the reader say the list is partial instead
 * of silently hiding the rest of the vocabulary.
 */
export function buildIncidentalGlossMap(
  cards: ReadonlyArray<{ id: number; front: string; back: string | null }>,
  limit: number = INCIDENTAL_GLOSS_CARD_LIMIT,
): IncidentalGlossVocabulary {
  const considered = cards.slice(0, Math.max(0, limit))
  const map = new Map<string, { cardId: number; definition: string }>()

  for (const card of considered) {
    const front = normalizeGlossWord(card.front)
    const back = (card.back ?? '').trim()
    if (front.length < INCIDENTAL_GLOSS_MIN_FRONT_LENGTH) continue
    if (/\s/.test(front)) continue
    if (back.length === 0) continue
    if (map.has(front)) continue
    map.set(front, { cardId: card.id, definition: back })
  }

  return {
    map,
    consideredCards: considered.length,
    truncated: cards.length > considered.length,
  }
}

export * from './alertness'
