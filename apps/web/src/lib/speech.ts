'use client'

/**
 * Text-to-speech (Web Speech API) — per-card read-aloud on the review page.
 * Graceful everywhere: when speechSynthesis is missing every call is a no-op.
 */
export function isSpeechAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

import { getDuckController } from './audio-duck'

/** Releases the in-flight duck hold, if any; see speak(). */
let releaseDuck: (() => void) | null = null

/** Speaks `text` in the UI language; cancels any in-flight utterance first. */
export function speak(text: string, lang?: string): void {
  if (!isSpeechAvailable() || !text.trim()) return
  try {
    window.speechSynthesis.cancel()
    releaseDuck?.()
    releaseDuck = null
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 600))
    utterance.lang = lang ?? navigator.language
    utterance.rate = 1
    // Duck the ambient mixer while speaking (AMB-106). The controller loads
    // asynchronously; if it is not ready the utterance simply plays unducked.
    void getDuckController().then((duck) => {
      const release = duck.beginDuck()
      releaseDuck = release
      utterance.onend = () => {
        release()
        if (releaseDuck === release) releaseDuck = null
      }
      // A failed start releases immediately, restoring the bus within the
      // 1-second window (rule 6).
      utterance.onerror = utterance.onend
      window.speechSynthesis.speak(utterance)
    })
  } catch {
    /* speech is a nicety, never a dependency */
  }
}

export function stopSpeaking(): void {
  if (!isSpeechAvailable()) return
  try {
    window.speechSynthesis.cancel()
    releaseDuck?.()
    releaseDuck = null
  } catch {
    /* ignore */
  }
}
