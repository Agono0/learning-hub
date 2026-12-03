/**
 * Dictation into the capture box (spec 17.02 QCP-005; 18.71 WHS-001 to WHS-003).
 *
 * A learner speaks a note instead of typing it. The only speech engine the web app can reach today
 * is the browser's own recognition: the on-device Whisper model in `apps/web/src/lib/stt-client.ts`
 * is `whisper-tiny.en`, so an Arabic note through it comes back as wrong English words rather than
 * an error, nothing in the tree loads it, and its recorder resolves only from an event that never
 * fires. Dictation therefore offers the browser engine or nothing, and says which one is in use,
 * because browser speech may send the audio to the browser vendor's service.
 *
 * A transcript is never saved on its own. It lands in the capture field as editable text and the
 * learner presses Capture (WHS-003 rule 1), so a misheard word costs an edit instead of a wrong note,
 * and an empty transcript is never reported as a success.
 *
 * Pure: the capability, the text already in the box and the transcript go in; the next text and the
 * one thing to show come out.
 */

/**
 * The longest dictation one capture accepts. Beyond this the spoken text is cut at a word boundary
 * and the learner is told how much was dropped; their typed text is never cut.
 */
export const DICTATION_MAX_CHARS = 2000

/** Fewer letter or digit characters than this is "nothing heard", not a note (WHS-003 rule 3). */
export const NOTHING_HEARD_MIN_CHARS = 2

export interface DictationCapability {
  /** Whether the browser exposes `SpeechRecognition` or `webkitSpeechRecognition`. */
  webSpeechAvailable: boolean
}

export interface DictationPlan {
  /** What the microphone does: browser speech, or nothing and the field stays a typing field. */
  engine: 'webspeech' | 'none'
  /** Browser speech may send the audio to the browser vendor's speech service. */
  leavesDevice: boolean
  /** The line shown while it listens, so the learner knows where the audio may go. */
  noticeTemplate: string | null
  /** What is shown instead of a working microphone when there is no engine. */
  fallbackTemplate: string | null
}

export function dictationPlan(capability: DictationCapability): DictationPlan {
  if (capability.webSpeechAvailable)
    return {
      engine: 'webspeech',
      leavesDevice: true,
      noticeTemplate: 'capture.dictation.leavesDevice',
      fallbackTemplate: null,
    }
  return {
    engine: 'none',
    leavesDevice: false,
    noticeTemplate: null,
    fallbackTemplate: 'capture.dictation.unsupported',
  }
}

/** WHS-003 rule 3: punctuation, spaces or a single letter are nothing heard, not a note. */
export function isNothingHeard(transcript: string): boolean {
  return transcript.replace(/[^\p{L}\p{N}]/gu, '').length < NOTHING_HEARD_MIN_CHARS
}

export interface DictationInsert {
  /** The whole capture field after this dictation, ready to edit. */
  text: string
  /** Only what this transcript added, after trimming and the word boundary cut. */
  inserted: string
  /** Characters of the spoken text that did not fit; 0 when all of it landed. */
  removedChars: number
  nothingHeard: boolean
}

/**
 * The capture field after a transcript. The transcript is appended to what the learner already
 * typed rather than replacing it, runs of whitespace collapse to one space, and the cut at
 * `maxChars` falls on a word boundary so the last word is dropped rather than halved.
 */
export function applyTranscript(
  current: string,
  transcript: string,
  maxChars: number = DICTATION_MAX_CHARS,
): DictationInsert {
  if (isNothingHeard(transcript))
    return { text: current, inserted: '', removedChars: 0, nothingHeard: true }

  const spoken = transcript.replace(/\s+/g, ' ').trim()
  const before = current.replace(/\s+$/, '')
  const separator = before === '' ? '' : ' '
  const room = Math.max(0, maxChars - before.length - separator.length)
  if (room === 0)
    return { text: before, inserted: '', removedChars: spoken.length, nothingHeard: false }

  const kept = cutAtWordBoundary(spoken, room)
  return {
    text: before + separator + kept,
    inserted: kept,
    removedChars: spoken.length - kept.length,
    nothingHeard: false,
  }
}

/** Cuts at the last space that fits; a single unbroken run is cut at the limit. */
function cutAtWordBoundary(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text
  let end = Math.max(0, maxChars)
  // Never split a surrogate pair (an emoji or a rare script character) in half.
  const code = text.charCodeAt(end)
  if (end > 0 && code >= 0xdc00 && code <= 0xdfff) end -= 1
  const window = text.slice(0, end)
  const lastSpace = window.search(/\s\S*$/)
  return lastSpace > 0 ? window.slice(0, lastSpace).trimEnd() : window
}

export type DictationFailureReason =
  | 'consent-required'
  | 'unsupported'
  | 'permission-denied'
  | 'no-service'
  | 'device-unavailable'
  | 'nothing-heard'

export interface DictationFailure {
  reason: DictationFailureReason
  /** Every failure leaves what the learner typed in the box; nothing here clears the field. */
  keepsTypedText: true
  /** Whether pressing the microphone again can work without changing anything. */
  retryable: boolean
  template: string
}

const FAILURE_TEMPLATES: Record<DictationFailureReason, string> = {
  'consent-required': 'capture.dictation.consentRequired',
  unsupported: 'capture.dictation.unsupported',
  'permission-denied': 'capture.dictation.permissionDenied',
  'no-service': 'capture.dictation.noService',
  'device-unavailable': 'capture.dictation.deviceUnavailable',
  'nothing-heard': 'capture.dictation.nothingHeard',
}

export function dictationFailure(reason: DictationFailureReason): DictationFailure {
  return {
    reason,
    keepsTypedText: true,
    retryable:
      reason === 'nothing-heard' || reason === 'no-service' || reason === 'consent-required',
    template: FAILURE_TEMPLATES[reason],
  }
}

/**
 * The failure behind a `SpeechRecognitionErrorEvent.error` code, or null when the code is not a
 * failure at all (`aborted` is what pressing stop produces).
 */
export function failureFromErrorCode(code: string): DictationFailure | null {
  switch (code) {
    case 'aborted':
      return null
    case 'not-allowed':
    case 'service-not-allowed':
      return dictationFailure('permission-denied')
    case 'no-speech':
      return dictationFailure('nothing-heard')
    case 'audio-capture':
      return dictationFailure('device-unavailable')
    default:
      return dictationFailure('no-service')
  }
}

/**
 * The language handed to the recogniser. The browser's tag carries the region ("ar-EG"), which is
 * what a recogniser needs to hear Egyptian Arabic rather than formal Arabic, so it wins whenever it
 * agrees with the interface language; otherwise the interface language is what the learner reads and
 * therefore what they will speak.
 */
export function dictationLang(uiLocale: string, browserLang: string): string {
  const ui = (uiLocale || 'en').split('-')[0]!.toLowerCase()
  const browser = (browserLang || 'en').split('-')[0]!.toLowerCase()
  if (browser === ui && browserLang.trim() !== '') return browserLang
  return uiLocale.trim() === '' ? browserLang || 'en' : uiLocale
}
