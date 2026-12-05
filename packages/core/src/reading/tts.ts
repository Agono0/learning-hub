/**
 * Read aloud (spec 18/24 CIT-005).
 *
 * Only on-device OS voices are used, so this module holds the state machine and the text it feeds to the voice,
 * never a voice service. Sentences are cut here because skip-sentence and the reading highlight both need the same
 * boundaries. The reading highlight is its own thing: it marks where the voice is, and it is never written as an
 * annotation highlight, which would leave marks in the document nobody made. Annotations are skipped by default, so
 * the voice reads the book and not the reader's marginalia.
 */

export const SPEED_MIN = 0.75
export const SPEED_MAX = 2
export const SPEED_STEPS: readonly number[] = [0.75, 1, 1.25, 1.5, 1.75, 2]

export type TtsStatus = 'idle' | 'playing' | 'paused'

export interface TtsState {
  status: TtsStatus
  /** Sentence boundaries into the text handed to the voice. */
  sentences: string[]
  index: number
  speed: number
  /** True when the reader turned on audio mode, which keeps reading in the background. */
  audioMode: boolean
}

export interface ReadBlock {
  text: string
  /** True when the block is the reader's own annotation rather than the document. */
  annotation?: boolean
}

export function clampSpeed(speed: number): number {
  if (!Number.isFinite(speed)) return 1
  return Math.min(SPEED_MAX, Math.max(SPEED_MIN, Math.round(speed * 100) / 100))
}

/** Sentence split on Latin and Arabic end punctuation, keeping the text itself untouched. */
export function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?؟۔]+[.!?؟۔]*/g) ?? []
  return parts.map((p) => p.trim()).filter((p) => p !== '')
}

/** The text the voice reads: annotations left out unless the reader asks for them. */
export function spokenText(
  blocks: readonly ReadBlock[],
  opts: { includeAnnotations?: boolean } = {},
): string {
  const include = opts.includeAnnotations === true
  return blocks
    .filter((b) => include || b.annotation !== true)
    .map((b) => b.text.trim())
    .filter((t) => t !== '')
    .join('\n\n')
}

export function start(
  blocks: readonly ReadBlock[],
  opts: { speed?: number; includeAnnotations?: boolean } = {},
): TtsState {
  const sentences = splitSentences(spokenText(blocks, opts))
  return {
    status: 'playing',
    sentences,
    index: 0,
    speed: clampSpeed(opts.speed ?? 1),
    audioMode: false,
  }
}

export function pause(state: TtsState): TtsState {
  return state.status === 'playing' ? { ...state, status: 'paused' } : state
}

export function resume(state: TtsState): TtsState {
  return state.status === 'paused' ? { ...state, status: 'playing' } : state
}

export function setSpeed(state: TtsState, speed: number): TtsState {
  return { ...state, speed: clampSpeed(speed) }
}

/** Skip moves one sentence, and stops at the end rather than wrapping to the start. */
export function skipSentence(state: TtsState): TtsState {
  if (state.index >= state.sentences.length - 1) return { ...state, status: 'idle' }
  return { ...state, index: state.index + 1 }
}

/** Leaving the foreground pauses unless audio mode is on. */
export function onBackground(state: TtsState): TtsState {
  return state.audioMode ? state : pause(state)
}

/** The language handed to the voice: the text's own, unless the reader picked one. */
export function languageFor(text: string, override?: string | null): string {
  if (override !== undefined && override !== null && override !== '') return override
  const arabic = (text.match(/[\u0600-\u06ff]/g) ?? []).length
  const letters = (text.match(/[A-Za-z\u0600-\u06ff]/g) ?? []).length
  if (letters === 0) return 'en'
  return arabic / letters > 0.4 ? 'ar' : 'en'
}

/** A missing OS voice is said out loud in the control, not discovered as silence. */
export function voiceAvailable(language: string, installed: readonly string[]): boolean {
  return installed.some((voice) => voice.toLowerCase().startsWith(language.toLowerCase()))
}
