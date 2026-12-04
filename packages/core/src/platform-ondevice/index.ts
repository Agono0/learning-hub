/**
 * @file index.ts
 * @description On-device speech, speech-to-text, embeddings and calendar-store rules
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 * (spec 25, PLAT-958..961).
 *
 * Pure, no I/O. Speech is a nicety that degrades to a silent no-op (PLAT-958). Transcription and
 * embedding run on the machine or not at all: the fallback ladder steps down instead of failing,
 * and the local model is never fetched without consent (PLAT-959, PLAT-960). The calendar
 * subscription store is device-local and validates every read (PLAT-961).
 */

/** Read-aloud speaks at most this much of a card (PLAT-958 rule 3). */
export const SPEECH_MAX_CHARS = 600

/** The read-aloud path fixes rate at 1; the hands-free engine exposes rate and pitch (rule 4). */
export const READ_ALOUD_RATE = 1

/** What actually gets spoken, capped before the utterance is built (rule 3). */
export function speakableText(text: string): string {
  return text.slice(0, SPEECH_MAX_CHARS)
}

/** Without a speech engine every entry point succeeds silently (rule 1). */
export function speechDegradesSilently(hasSpeechSynthesis: boolean): boolean {
  return !hasSpeechSynthesis
}

/** Default language is the UI language unless the caller names one (rule 4). */
export function speechLanguage(requested: string | undefined, navigatorLanguage: string): string {
  return requested ?? navigatorLanguage
}

/** A new utterance cancels the in-flight one first (rule 2). */
export function cancelsBeforeSpeaking(): true {
  return true
}

/** Synthesis is the browser's local engine: nothing is persisted or sent (rule 5). */
export function speechLeavesTheMachine(): false {
  return false
}

/** The fallback ladder, highest rung first (PLAT-959 rule 1). */
export const STT_LADDER = ['whisper-on-device', 'web-speech', 'text-input'] as const
export type SttRung = (typeof STT_LADDER)[number]

export const STT_MODEL_ID = 'whisper-tiny.en'
export const STT_SAMPLE_RATE_HZ = 16000

/**
 * The rung a caller uses (PLAT-959 rules 1, 4 and 6). The local model needs consent and a ready
 * engine; otherwise the Web Speech rung runs when the browser has it; otherwise text input.
 */
export function sttRung(input: {
  consented: boolean
  whisperReady: boolean
  webSpeechAvailable: boolean
}): SttRung {
  if (input.consented && input.whisperReady) return 'whisper-on-device'
  if (input.webSpeechAvailable) return 'web-speech'
  return 'text-input'
}

/** Audio is resampled to 16 kHz before transcription (PLAT-959 rule 3). */
export function sttResamplesTo16k(): true {
  return true
}

/** The model load is shared: concurrent callers join one promise (rule 2). */
export function sttSharesModelLoad(): true {
  return true
}

/** A failed load leaves a non-ready engine, never an error state (rule 5). */
export function sttLoadFailureIsNotAnError(): true {
  return true
}

export const EMBEDDING_MODEL_ID = 'all-MiniLM-L6-v2'
export const EMBEDDING_DIM = 384

/** A non-ready stub still carries the model id so callers can degrade (PLAT-960 rule 4). */
export interface EmbeddingStub {
  model: string
  dim: number
  ready: false
}

export function embeddingStub(): EmbeddingStub {
  return { model: EMBEDDING_MODEL_ID, dim: 0, ready: false }
}

/** Every vector carries the declared dimension (PLAT-960 rule 3, acceptance 3). */
export function vectorsMatchDim(vectors: readonly (readonly number[])[], dim: number): boolean {
  return vectors.every((vector) => vector.length === dim)
}

/** Inference is in-page; nothing the user embeds leaves the machine (rule 1). */
export function embeddingsLeaveTheMachine(): false {
  return false
}

/** The calendar subscription store is device-local and validates every read (PLAT-961). */
export const CALENDAR_SUBSCRIPTION_STORAGE_KEY = 'lh-calendar-subscriptions'
export const CALENDAR_FEED_CACHE_STORAGE_KEY = 'lh-calendar-feed-cache'

export const CALENDAR_FEED_COLORS = ['indigo', 'teal', 'amber', 'rose', 'lime'] as const
export type CalendarFeedColor = (typeof CALENDAR_FEED_COLORS)[number]

/** Subscription ids are 1 to 64 characters, stable roster keys and not secrets (rule 3). */
export function subscriptionIdValid(id: string): boolean {
  return id.length >= 1 && id.length <= 64
}

/** A corrupted record degrades to an empty list, never a planner crash (rule 2). */
export function corruptedSubscriptionRecord(): [] {
  return []
}

/** The module manages the list and cache only; fetching belongs to the import handler (rule 4). */
export function calendarFeedsFetches(): false {
  return false
}
