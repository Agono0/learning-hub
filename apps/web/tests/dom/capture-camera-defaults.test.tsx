/**
 * The camera panel starts from the scan defaults (CAP-17).
 *
 * Arabic first and handwriting on in Settings means the next scan opens with Arabic, handwriting
 * on, its quality note showing. A change made after a scan has started waits for the next one.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { writeStoredSetting } from '@/lib/settings-store'
import { CameraScanPanel } from '../../src/components/capture/intake/CameraScanPanel'

const en = createTranslator('en').t

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

const languageSelect = () =>
  screen.getAllByLabelText(en('capture.camera.text'))[0] as HTMLSelectElement
const handwritingSwitch = () => screen.getByLabelText(en('capture.handwriting.heading'))

describe('CameraScanPanel scan defaults', () => {
  it('opens with mixed detection and handwriting off when nothing is set', () => {
    render(<CameraScanPanel />)
    expect(languageSelect().value).toBe('mixed')
    expect(handwritingSwitch().getAttribute('aria-checked')).toBe('false')
    expect(screen.queryByTestId('handwriting-note')).toBeNull()
  })

  it('applies the stored order and handwriting on mount, with the quality note', async () => {
    window.localStorage.setItem('capture.scan.languages', JSON.stringify(['ar', 'en']))
    window.localStorage.setItem('capture.scan.handwriting', 'true')
    render(<CameraScanPanel />)
    await waitFor(() => expect(languageSelect().value).toBe('ar'))
    expect(handwritingSwitch().getAttribute('aria-checked')).toBe('true')
    expect(screen.getByTestId('handwriting-note').textContent).toBe(
      en('capture.settings.handwritingLowerQuality'),
    )
  })

  it('a change before any page is taken applies, and one after the first page waits', async () => {
    render(<CameraScanPanel />)
    act(() => {
      writeStoredSetting('capture.scan.languages', ['en'])
    })
    await waitFor(() => expect(languageSelect().value).toBe('en'))

    const file = new File(['x'], 'page.png', { type: 'image/png' })
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    fireEvent.change(input, { target: { files: [file] } })
    // The page is added once it has been measured; jsdom cannot decode it, so the scan has still
    // started: the first file marks it.
    await new Promise((resolve) => setTimeout(resolve, 20))
    act(() => {
      writeStoredSetting('capture.scan.languages', ['ar'])
    })
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(languageSelect().value).toBe('en')
  })
})
