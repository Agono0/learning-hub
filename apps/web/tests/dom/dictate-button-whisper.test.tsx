/**
 * The on-device path, rendered (spec 18.71 WHS-001/002).
 *
 * The browser has no recogniser here, so the button picks the on-device model: it asks about the
 * download first, downloads only on a yes, records through the consent-gated recorder, and names
 * what the model refuses instead of returning wrong words. The model itself is mocked - nothing
 * is fetched in a test - which is why these tests prove the wiring, not the download.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const mocks = vi.hoisted(() => ({
  getWhisperEngine: vi.fn(),
  recordMicAudio: vi.fn(),
}))

vi.mock('../../src/lib/stt-client', () => ({
  getWhisperEngine: (...args: unknown[]) => mocks.getWhisperEngine(...args),
  recordMicAudio: (...args: unknown[]) => mocks.recordMicAudio(...args),
  whisperDownloadFacts: () => ({
    model: 'onnx-community/whisper-tiny.en',
    dtype: 'q8',
    bytes: 43_263_838,
    megabytes: 43,
    sizeSource: 'https://huggingface.co/api/models/onnx-community/whisper-tiny.en/tree/main',
  }),
}))

import { DictateButton } from '../../src/components/capture/DictateButton'

function Harness() {
  const [text, setText] = React.useState('')
  return (
    <div>
      <textarea aria-label="capture" value={text} onChange={(e) => setText(e.target.value)} />
      <DictateButton value={text} onChange={setText} />
    </div>
  )
}

function field() {
  return screen.getByLabelText('capture') as HTMLTextAreaElement
}

function readyEngine(transcribeResult: unknown) {
  return {
    model: 'onnx-community/whisper-tiny.en',
    ready: true,
    unavailableReason: null,
    transcribe: vi.fn(async () => transcribeResult),
  }
}

describe('DictateButton, on-device engine', () => {
  beforeEach(() => {
    window.localStorage.clear()
    ;(window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition = undefined
    ;(window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition =
      undefined
    mocks.getWhisperEngine.mockReset()
    mocks.recordMicAudio.mockReset()
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
  })

  it('asks about the download, and fetches nothing before the answer', () => {
    render(<Harness />)

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))

    expect(screen.getByRole('dialog', { name: 'Use the microphone for dictation?' })).toBeTruthy()
    expect(screen.getByText(/43 MB/)).toBeTruthy()
    expect(mocks.getWhisperEngine).not.toHaveBeenCalled()
  })

  it('downloads on a yes, records with the stored consent, and appends the transcript', async () => {
    const engine = readyEngine({ ok: true, text: 'a spoken thought' })
    mocks.getWhisperEngine.mockImplementation(
      async (options: { onProgress?: (info: object) => void }) => {
        options.onProgress?.({ status: 'progress', progress: 0.4 })
        return engine
      },
    )
    mocks.recordMicAudio.mockReturnValue({
      result: Promise.resolve(new Float32Array(16)),
      stop: vi.fn(),
    })
    render(<Harness />)

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Use the microphone' }))
    })

    await waitFor(() => expect(field().value).toBe('a spoken thought'))

    expect(mocks.getWhisperEngine).toHaveBeenCalledTimes(1)
    expect(mocks.getWhisperEngine.mock.calls[0]![0]).toMatchObject({ consent: true })
    expect(mocks.recordMicAudio).toHaveBeenCalledTimes(1)
    const hasConsent = mocks.recordMicAudio.mock.calls[0]![2] as () => boolean
    expect(hasConsent()).toBe(true)
    expect(engine.transcribe).toHaveBeenCalledWith(expect.any(Float32Array), { lang: 'en' })
  })

  it('disables the control, with its reason, when the model cannot load and no recogniser exists', async () => {
    mocks.getWhisperEngine.mockResolvedValue({
      model: 'onnx-community/whisper-tiny.en',
      ready: false,
      unavailableReason: 'load-failed',
      transcribe: vi.fn(),
    })
    render(<Harness />)

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Use the microphone' }))
    })

    // Disabled, not gone: the person can still see what is missing and why.
    await waitFor(() =>
      expect((screen.getByRole('button', { name: 'Dictate' }) as HTMLButtonElement).disabled).toBe(
        true,
      ),
    )
    expect(screen.getByText('No speech engine in this browser')).toBeTruthy()
  })

  it('names the language the model cannot do instead of returning wrong words', async () => {
    mocks.getWhisperEngine.mockResolvedValue(
      readyEngine({ ok: false, reason: 'unsupported-language' }),
    )
    mocks.recordMicAudio.mockReturnValue({
      result: Promise.resolve(new Float32Array(16)),
      stop: vi.fn(),
    })
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    render(<Harness />)

    fireEvent.click(screen.getAllByRole('button')[0]!)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'استخدام الميكروفون' }))
    })

    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('whisper-tiny.en'))
    expect(field().value).toBe('')
  })

  it('says the model did not load rather than hanging on a download', async () => {
    mocks.getWhisperEngine.mockResolvedValue({
      model: 'onnx-community/whisper-tiny.en',
      ready: false,
      unavailableReason: 'load-failed',
      transcribe: vi.fn(),
    })
    render(<Harness />)

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Use the microphone' }))
    })

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain('The on-device model did not load'),
    )
    expect(mocks.recordMicAudio).not.toHaveBeenCalled()
  })
})
