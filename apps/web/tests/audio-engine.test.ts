/**
 * Audio engine guards on a server or a test runner with no browser (spec 08 ambient focus).
 * This covers only the no-window and no-navigator branches of `audio-engine.ts`. It does not
 * drive speech, chimes or wake locks in a browser, and it does not test the sound itself.
 */
import { describe, expect, it } from 'vitest'
import { acquireWakeLock, listenForSpeech, playChime, speakText, stopSpeaking } from '../src/lib/audio-engine'

describe('audio engine without a browser', () => {
  it('speakText resolves at once and does not reject when speech is not available', async () => {
    await expect(speakText('hello')).resolves.toBeUndefined()
  })

  it('stopSpeaking does nothing and does not throw', () => {
    expect(() => stopSpeaking()).not.toThrow()
  })

  it('listenForSpeech resolves to an empty transcript when there is no window', async () => {
    await expect(listenForSpeech(10)).resolves.toBe('')
  })

  it('playChime returns without playing for each cue', () => {
    expect(() => playChime('listen')).not.toThrow()
    expect(() => playChime('success', 50)).not.toThrow()
    expect(() => playChime('fail')).not.toThrow()
    expect(() => playChime(440)).not.toThrow()
  })

  it('acquireWakeLock resolves to null when the platform has no wake lock', async () => {
    await expect(acquireWakeLock()).resolves.toBeNull()
  })
})
