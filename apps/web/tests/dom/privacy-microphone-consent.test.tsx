/**
 * Settings > Privacy, the microphone consent row (spec 18.71 WHS-003).
 *
 * The revoke control used to exist only inside the quick-capture HUD, where it is hidden while
 * dictating. This row is the reachable one, so the test has to prove three things: it shows the
 * stored answer for every value, pressing either button writes that value, and the sentence it
 * shows follows the store rather than a local copy - which is what makes it honest after a change
 * made somewhere else, like the HUD's own link.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'

import { PrivacySection } from '../../app/settings/sections/PrivacySection'
import { readStoredSetting } from '../../src/lib/settings-store'
import { createDictation } from '../../src/lib/dictation'

const CONSENT = 'voice.speech-consent'

/**
 * Read through the same function the dictation gate calls, not through localStorage: the claim is
 * that the button writes what the gate reads, and reading the raw key would not prove that.
 */
function storedConsent() {
  return readStoredSetting<string>(CONSENT)
}

function renderSection() {
  return render(<PrivacySection />)
}

describe('Settings > Privacy > dictation microphone', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
  })

  it('shows the stored answer for each of the three values', () => {
    window.localStorage.setItem(CONSENT, JSON.stringify('granted'))
    renderSection()
    expect(screen.getByText('On. Dictation may open the microphone.')).toBeTruthy()
    cleanup()

    window.localStorage.setItem(CONSENT, JSON.stringify('declined'))
    renderSection()
    expect(screen.getByText('Off. Dictation will not open the microphone.')).toBeTruthy()
    cleanup()

    window.localStorage.removeItem(CONSENT)
    renderSection()
    expect(screen.getByText('Not answered yet. Dictation asks before it starts.')).toBeTruthy()
  })

  it('writes granted when the learner allows the microphone', () => {
    window.localStorage.setItem(CONSENT, JSON.stringify('declined'))
    renderSection()

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Allow the microphone' }))
    })

    expect(storedConsent()).toBe('granted')
    expect(screen.getByText('On. Dictation may open the microphone.')).toBeTruthy()
    expect(screen.queryByText('Off. Dictation will not open the microphone.')).toBeNull()
  })

  it('writes declined when the learner turns the microphone off', () => {
    window.localStorage.setItem(CONSENT, JSON.stringify('granted'))
    renderSection()

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Turn the microphone off' }))
    })

    expect(storedConsent()).toBe('declined')
    expect(screen.getByText('Off. Dictation will not open the microphone.')).toBeTruthy()
  })

  it('follows the store, not a local copy, when the value changes elsewhere', () => {
    renderSection()
    expect(screen.getByText('Not answered yet. Dictation asks before it starts.')).toBeTruthy()

    // The HUD's own revoke link writes the same key; the row must not keep showing the old answer.
    act(() => {
      window.localStorage.setItem(CONSENT, JSON.stringify('declined'))
      window.dispatchEvent(new CustomEvent('lh-settings-changed', { detail: { id: CONSENT } }))
    })

    expect(screen.getByText('Off. Dictation will not open the microphone.')).toBeTruthy()
  })

  it('changes what the dictation gate does on the next start, in both directions', () => {
    // The row, the store and the gate, end to end: the gate reads the same key through the same
    // function, so a row that wrote anywhere else would leave this failing.
    const startAndReadReason = () => {
      const onFailure = vi.fn()
      const dictation = createDictation({
        lang: 'en-US',
        ctor: null,
        hasConsent: () => readStoredSetting<string>('voice.speech-consent') === 'granted',
        handlers: {
          onText: () => {},
          onListening: () => {},
          onFailure,
          currentText: () => '',
        },
      })
      dictation.start()
      return onFailure.mock.calls[0]?.[0]?.reason
    }

    renderSection()
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Turn the microphone off' }))
    })
    expect(startAndReadReason()).toBe('consent-required')

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Allow the microphone' }))
    })
    // Consent now passes, so the start falls through to the next check (no recogniser in jsdom).
    expect(startAndReadReason()).toBe('unsupported')
  })
})
