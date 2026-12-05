/**
 * The microphone question, rendered (spec 18.71 WHS-002).
 *
 * The dialog has to say the true thing for the engine in play: the browser's recogniser may send
 * the voice to the browser's speech service, while the on-device model is a download of
 * whisper-tiny.en at about 43 MB. A learner reading the wrong sentence would be agreeing to
 * something that is not happening, which is why both are asserted here.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { VoiceConsentDialog } from '../../src/components/capture/VoiceConsentDialog'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

describe('VoiceConsentDialog', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
  })

  it('asks the browser-engine question, with the voice leaving the device', () => {
    render(<VoiceConsentDialog engine="webspeech" onAnswer={() => {}} />)

    expect(screen.getByRole('dialog', { name: 'Use the microphone for dictation?' })).toBeTruthy()
    expect(screen.getByText('This browser\u2019s speech service')).toBeTruthy()
    expect(
      screen.getByText('Browser speech may send your voice to your browser\u2019s speech service.'),
    ).toBeTruthy()
    expect(screen.queryByText(/43 MB/)).toBeNull()
  })

  it('asks the on-device question, naming the model and the size in Latin', () => {
    render(<VoiceConsentDialog engine="whisper" onAnswer={() => {}} />)

    expect(screen.getByText('On-device model (whisper-tiny.en)')).toBeTruthy()
    const body = screen
      .getAllByText(/whisper-tiny\.en/)
      .find((node) => stripIsolates(node.textContent ?? '').includes('43 MB'))
    expect(body).toBeTruthy()
    expect(body!.textContent).toContain('Nothing is downloaded until you allow it.')
    expect(screen.queryByText(/may send your voice/)).toBeNull()
  })

  it('reports both answers', () => {
    const onAnswer = vi.fn()
    render(<VoiceConsentDialog engine="webspeech" onAnswer={onAnswer} />)

    fireEvent.click(screen.getByRole('button', { name: 'Use the microphone' }))
    expect(onAnswer).toHaveBeenCalledWith('granted')

    fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
    expect(onAnswer).toHaveBeenCalledWith('declined')
  })

  it('describes itself as the inline question it is, not a modal', () => {
    render(<VoiceConsentDialog engine="webspeech" onAnswer={() => {}} />)

    const dialog = screen.getByRole('dialog', { name: 'Use the microphone for dictation?' })
    // Nothing here traps focus or makes the page behind inert, so claiming modality would tell a
    // screen reader the rest of the page is inert while Tab walks straight out of the panel.
    expect(dialog.getAttribute('aria-modal')).toBeNull()
    // Both answers stay reachable, which is the point of asking in place.
    expect(screen.getByRole('button', { name: 'Use the microphone' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Not now' })).toBeTruthy()
  })

  it('speaks Arabic in the Arabic interface and keeps the model name in Latin', () => {
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    render(<VoiceConsentDialog engine="whisper" onAnswer={() => {}} />)

    expect(screen.getByText('أستخدم الميكروفون للإملاء؟')).toBeTruthy()
    const body = screen
      .getAllByText(/whisper-tiny\.en/)
      .find((node) => stripIsolates(node.textContent ?? '').includes('43 ميغابايت'))
    expect(body).toBeTruthy()
    expect(body!.textContent).not.toContain('Dictation on this device')
    expect(screen.getByRole('button', { name: 'استخدام الميكروفون' })).toBeTruthy()
  })
})
