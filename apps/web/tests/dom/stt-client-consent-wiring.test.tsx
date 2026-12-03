/**
 * The microphone consent, wired for real (spec 18.71 WHS-003).
 *
 * `recordMicAudio` takes the consent as a caller-supplied reader, so a signature alone proves
 * nothing: every other test in this PR hands it a stub. This file drives it with the wiring the
 * body mandates - `() => readStoredSetting('voice.speech-consent') === 'granted'` - against the
 * real settings store, the same key the dictation gate and the Privacy row read. If the store and
 * the recorder ever disagree about what "granted" means, this fails.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { readStoredSetting, writeStoredSetting } from '../../src/lib/settings-store'
import { recordMicAudio } from '../../src/lib/stt-client'

const CONSENT = 'voice.speech-consent'

/** Exactly the wiring the PR body tells a caller to pass. */
const hasConsent = () => readStoredSetting<string>(CONSENT) === 'granted'

function installMediaDevices() {
  const getUserMedia = vi.fn(async () => {
    throw new Error('no device in this environment')
  })
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia },
  })
  return getUserMedia
}

async function reasonOf(recording: { result: Promise<Float32Array> }) {
  try {
    await recording.result
    return 'resolved'
  } catch (error) {
    return (error as { reason?: string }).reason ?? 'unknown'
  }
}

describe('recordMicAudio through the real stored consent', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('refuses a declined answer before it asks for the microphone', async () => {
    writeStoredSetting(CONSENT, 'declined')
    const getUserMedia = installMediaDevices()

    const recording = recordMicAudio(15000, undefined, hasConsent)

    expect(await reasonOf(recording)).toBe('consent-required')
    expect(getUserMedia).not.toHaveBeenCalled()
  })

  it('treats an unanswered setting as no consent, not as permission', async () => {
    const getUserMedia = installMediaDevices()

    const recording = recordMicAudio(15000, undefined, hasConsent)

    expect(await reasonOf(recording)).toBe('consent-required')
    expect(getUserMedia).not.toHaveBeenCalled()
  })

  it('gets past the consent check when the stored answer is granted', async () => {
    writeStoredSetting(CONSENT, 'granted')
    const getUserMedia = installMediaDevices()

    const recording = recordMicAudio(15000, undefined, hasConsent)

    // The fake device refuses, which is the proof the gate let the call through: reaching
    // getUserMedia is exactly what a refused consent must prevent.
    expect(await reasonOf(recording)).toBe('permission-denied')
    expect(getUserMedia).toHaveBeenCalledTimes(1)
  })

  it('stops the next recording when the answer is revoked in between', async () => {
    writeStoredSetting(CONSENT, 'granted')
    installMediaDevices()
    await reasonOf(recordMicAudio(15000, undefined, hasConsent))

    writeStoredSetting(CONSENT, 'declined')

    expect(await reasonOf(recordMicAudio(15000, undefined, hasConsent))).toBe('consent-required')
  })
})
