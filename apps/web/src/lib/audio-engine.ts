/**
 * Learning HUB — Client-side Web Audio & Speech Synthesis/Recognition Engine.
 *
 * Provides hands-free audio playback, microphone speech recognition,
 * screen wake-lock, and audio feedback beeps.
 */
import { dictationLang } from '@learning-hub/core/capture/dictation'
import { getMasterGain, getSharedAudioContext } from './audio-graph'
import { readStoredSetting } from './settings-store'
import { detectSpeechLang } from './speech-text'

export interface SpeechSynthesisOptions {
  rate?: number
  pitch?: number
  lang?: string
  /** Overrides the reader's own speech level, for a surface that knows better. */
  volume?: number
}

/** The channels the reader can set a level for in settings > audio and playback. */
export type AudioChannel = 'vlm.speech-volume' | 'vlm.ui-sounds-volume' | 'vlm.card-audio-volume'

/**
 * The level to play one channel at: the reader's own setting, held under their headphone safety
 * ceiling.
 *
 * These three rows have been on the settings page since spec 13 and nothing read them, so moving a
 * slider changed nothing. Every play path now asks here instead of using a constant, and the
 * ceiling multiplies in at the same moment, so lowering it lowers what is already playing rather
 * than only what starts next. The ceiling caps these three channels only; the ambient mixer has
 * its own cap (AMB-2400, `clampToCeiling`).
 */
export function audioLevelFor(channel: AudioChannel): number {
  const asked = Number(readStoredSetting<number>(channel))
  const ceiling = Number(readStoredSetting<number>('vlm.safety-ceiling'))
  const level = Number.isFinite(asked) ? Math.min(Math.max(asked, 0), 1) : 1
  const cap = Number.isFinite(ceiling) && ceiling > 0 ? Math.min(ceiling, 1) : 1
  return level * cap
}

/**
 * Speaks text using the browser SpeechSynthesis API.
 */
export function speakText(text: string, options?: SpeechSynthesisOptions): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      resolve()
      return
    }

    // Cancel any ongoing speech
    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    // The reader's playback speed applies to every spoken surface, not only the one with a speed
    // picker on it, so the default comes from the setting rather than from the engine.
    utterance.rate = options?.rate ?? Number(readStoredSetting<number>('audio.playback-speed'))
    utterance.pitch = options?.pitch ?? 1.0
    utterance.lang = options?.lang ?? detectSpeechLang(text)
    utterance.volume = options?.volume ?? audioLevelFor('vlm.speech-volume')

    utterance.onend = () => resolve()
    utterance.onerror = () => resolve()

    window.speechSynthesis.speak(utterance)
  })
}

/**
 * Stops any active speech synthesis.
 */
export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel()
  }
}

/**
 * Listens for user spoken answer via SpeechRecognition API.
 */
/** The subset of the Web Speech API recognizer used here (not in TS's DOM lib). */
interface SpeechRecognizer {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechResultEvent) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
}

interface SpeechResultEvent {
  results?: ArrayLike<ArrayLike<{ transcript: string }>>
}

type SpeechRecognizerCtor = new () => SpeechRecognizer

/** The standard or WebKit-prefixed recognizer constructor, if the browser has one. */
function speechRecognizerCtor(): SpeechRecognizerCtor | null {
  const w = window as Window & {
    SpeechRecognition?: SpeechRecognizerCtor
    webkitSpeechRecognition?: SpeechRecognizerCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/**
 * Opens the microphone and resolves with what was heard, or '' on silence, timeout or no engine.
 *
 * The recogniser language follows the interface language, the same way the capture box's dictation
 * does (`dictationLang`): a voice-tutor answer or a review card spoken in Arabic has to be heard as
 * Arabic. It was pinned to 'en-US' here, so an Arabic learner's spoken answer came back as English
 * nonsense and was graded against words they never said.
 */
export function listenForSpeech(timeoutMs = 6000, uiLocale?: string): Promise<string> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve('')
      return
    }

    const SpeechRecognition = speechRecognizerCtor()

    if (!SpeechRecognition) {
      resolve('')
      return
    }

    try {
      const recognition = new SpeechRecognition()
      // Read at every listen rather than once: the learner can switch the interface language
      // between attempts, and the recogniser has to follow the language they will now speak.
      const locale = uiLocale ?? (readStoredSetting<string>('language.locale') as string)
      recognition.lang = dictationLang(
        locale,
        typeof navigator === 'undefined' ? 'en' : navigator.language,
      )
      recognition.continuous = false
      recognition.interimResults = false

      let resolved = false
      const timer = setTimeout(() => {
        if (!resolved) {
          resolved = true
          recognition.abort()
          resolve('')
        }
      }, timeoutMs)

      recognition.onresult = (event) => {
        if (!resolved) {
          resolved = true
          clearTimeout(timer)
          const transcript = event.results?.[0]?.[0]?.transcript ?? ''
          resolve(transcript)
        }
      }

      recognition.onerror = () => {
        if (!resolved) {
          resolved = true
          clearTimeout(timer)
          resolve('')
        }
      }

      recognition.onend = () => {
        if (!resolved) {
          resolved = true
          clearTimeout(timer)
          resolve('')
        }
      }

      recognition.start()
    } catch {
      resolve('')
    }
  })
}

/**
 * Plays a pleasant synthesizer tone (chime / beep) via Web Audio API.
 */
export function playChime(
  freqOrCue: number | 'listen' | 'success' | 'fail' = 520,
  durationMs = 200,
): void {
  if (typeof window === 'undefined') return
  // One shared AudioContext (audio-graph singleton): browsers cap concurrent
  // contexts, so creating one per chime made cues go silent after a few.
  void playChimeOnSharedGraph(freqOrCue, durationMs)
}

async function playChimeOnSharedGraph(
  freqOrCue: number | 'listen' | 'success' | 'fail',
  durationMs: number,
): Promise<void> {
  try {
    let freq = 520
    if (typeof freqOrCue === 'number') {
      freq = freqOrCue
    } else if (freqOrCue === 'listen') {
      freq = 660
    } else if (freqOrCue === 'success') {
      freq = 880
    } else if (freqOrCue === 'fail') {
      freq = 280
    }

    const ctx = await getSharedAudioContext()
    const master = await getMasterGain()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, ctx.currentTime)

    // The UI-sound level multiplies the chime's own amplitude, so a reader who turned it down
    // hears a quieter cue rather than none, and the safety ceiling still applies underneath.
    gain.gain.setValueAtTime(0.15 * audioLevelFor('vlm.ui-sounds-volume'), ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000)

    osc.connect(gain)
    gain.connect(master)
    osc.onended = () => {
      osc.disconnect()
      gain.disconnect()
    }

    osc.start()
    osc.stop(ctx.currentTime + durationMs / 1000)
  } catch {
    // Ignore audio context autoplay policy blocks
  }
}

/**
 * Requests a screen wake lock so the phone screen stays awake during audio commute sessions.
 */
export async function acquireWakeLock(): Promise<WakeLockSentinel | null> {
  if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
    try {
      return await navigator.wakeLock.request('screen')
    } catch {
      return null
    }
  }
  return null
}
