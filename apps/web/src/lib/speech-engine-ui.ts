/**
 * What the voice surface shows (spec 18.71 WHS-001 to WHS-003).
 *
 * Two engines can dictate, and they ask for different things: the browser's speech service may
 * send the voice away, while the on-device model is a one-time download. The label says which
 * engine is in play, the consent sentence follows that engine, and every refusal the clients can
 * return maps to one sentence a learner can act on. Pure: state in, catalog key out.
 */
import type { DictationFailureReason } from '@learning-hub/core/capture'

/** Which recogniser a dictation would use right now. */
export type SpeechEngine = 'whisper' | 'webspeech' | 'none'

/** The stored answer. `unasked` is the only state that has never been answered. */
export type SpeechConsent = 'unasked' | 'granted' | 'declined'

/** Every refusal the two clients can return, in the shape the UI needs to name it. */
export type SpeechRefusal =
  | 'consent-required'
  | 'unsupported-language'
  | 'nothing-heard'
  | 'permission-denied'
  | 'no-microphone'
  | 'no-service'
  | 'engine-not-ready'
  | 'unsupported'

/** The stored setting value, narrowed; anything unrecognised counts as never asked. */
export function parseConsent(
  value: string | boolean | string[] | number | undefined,
): SpeechConsent {
  return value === 'granted' || value === 'declined' ? value : 'unasked'
}

/**
 * A loaded model first, then the browser's own recogniser. With neither, the on-device model is
 * the only path there is - so the engine is `whisper` and its consent question is the download,
 * rather than a dead end that never offers the one thing that could work. A model that is not
 * downloaded never wins over a recogniser that does.
 *
 * `none` is for the case where that offer is spent: no recogniser, and a load that already failed
 * on this device, so the model is not merely unloaded - it is unavailable. Not while a download is
 * running, and never just because nothing is loaded yet: both of those are still the download.
 */
export function pickEngine(input: {
  whisperReady: boolean
  browserSpeechAvailable: boolean
  /** A load already failed here. Unloaded is not unavailable. */
  whisperUnavailable?: boolean
  /** A download is in flight: the model is neither absent nor ready. */
  downloadInFlight?: boolean
}): SpeechEngine {
  if (input.whisperReady) return 'whisper'
  if (input.browserSpeechAvailable) return 'webspeech'
  if (input.whisperUnavailable && !input.downloadInFlight) return 'none'
  return 'whisper'
}

export function engineLabelKey(engine: SpeechEngine): string {
  if (engine === 'whisper') return 'capture.speech.engineWhisper'
  if (engine === 'webspeech') return 'capture.speech.engineBrowser'
  return 'capture.speech.engineNone'
}

/**
 * The consent sentence for the engine in play. The browser asks about the voice leaving the
 * device; the model asks about the download. Showing the download sentence for a browser
 * recogniser would be a true sentence about something that is not happening.
 */
export function consentBodyKey(engine: SpeechEngine): string {
  if (engine === 'whisper') return 'capture.speech.consentDownload'
  if (engine === 'webspeech') return 'capture.dictation.leavesDevice'
  return 'capture.dictation.unsupported'
}

/** The question is asked until it is answered with a yes; a no asks again on the next press. */
export function shouldAskForConsent(consent: SpeechConsent): boolean {
  return consent !== 'granted'
}

const REFUSAL_KEYS: Record<SpeechRefusal, string> = {
  'consent-required': 'capture.dictation.consentRequired',
  'unsupported-language': 'capture.speech.unsupportedLanguage',
  'nothing-heard': 'capture.dictation.nothingHeard',
  'permission-denied': 'capture.dictation.permissionDenied',
  'no-microphone': 'capture.dictation.deviceUnavailable',
  'no-service': 'capture.dictation.noService',
  'engine-not-ready': 'capture.speech.engineNotReady',
  unsupported: 'capture.dictation.unsupported',
}

export function refusalMessageKey(refusal: SpeechRefusal): string {
  return REFUSAL_KEYS[refusal]
}

/**
 * The dictation session's failure reasons, mapped to the refusal the surface names. `no-service`
 * covers a recogniser that stopped and a browser that has none, which are one sentence to a
 * learner: try again, or type.
 */
export function refusalFromDictation(reason: DictationFailureReason): SpeechRefusal {
  switch (reason) {
    case 'consent-required':
      return 'consent-required'
    case 'permission-denied':
      return 'permission-denied'
    case 'device-unavailable':
      return 'no-microphone'
    case 'nothing-heard':
      return 'nothing-heard'
    case 'no-service':
      return 'no-service'
    case 'unsupported':
      return 'unsupported'
  }
}
