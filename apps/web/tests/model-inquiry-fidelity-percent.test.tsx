/**
 * The fidelity percentage is a fraction the panel divides before it formats (Refs #6951).
 *
 * The template lost its own `%` so `formatPercent` can pick the sign from the reader's numerals
 * setting, and the call site now divides `fidelityScore` by 100. A factor-of-100 error there does
 * not throw and does not fail a gate: it prints 1% where 100% belongs, on a studio panel where a
 * wrong-but-plausible number is exactly what nobody questions. These cases pin the two ends -
 * a perfect score and a middling one - in English and, for the numerals setting, in Arabic.
 *
 * The Arabic case asserts the formatted value rather than the whole sentence: the label comes from
 * the lane catalog and this suite registers catalogs the way the server does, so the number is the
 * part that must be Arabic-Indic digits and the Arabic sign (U+066A) whatever the label resolves to.
 *
 * NOT RUN YET: vitest cannot start in the box this was written in - @vitest/mocker has no
 * package.json in the shared node_modules store, so every run dies before collecting a file. The
 * formatter half was executed directly at this commit: formatPercent(1, 'en', {fractionDigits: 0},
 * 'latn') -> '100%', formatPercent(0.42, ...) -> '42%', formatPercent(1, 'ar', ..., 'arab') ->
 * '١٠٠٪' + U+061C. The DOM half is this file's first run wherever vitest works.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ fidelity: 100 }))

vi.mock('@learning-hub/core/model-inquiry', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@learning-hub/core/model-inquiry')>()
  return {
    ...actual,
    simulateMentalAnimation: () => ({
      valid: true,
      scenarioId: 'test-scenario',
      fidelityScore: state.fidelity,
      observations: [],
      contradictionsExposed: [],
    }),
  }
})

import { ModelInquiryStudio } from '@/components/ModelInquiryStudio'

/** Open the simulation phase and run it once with the score the case wants. */
async function runWith(fidelity: number) {
  state.fidelity = fidelity
  const phase = screen.getByRole('button', { name: /Mental Simulation/ })
  fireEvent.click(phase)
  const run = await screen.findByRole('button', { name: /Run Simulative Step-Through|المرور المحاكي/ })
  fireEvent.click(run)
  return run
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('ModelInquiryStudio fidelity percentage', () => {
  it('renders a perfect score as 100%, not 1%', async () => {
    render(<ModelInquiryStudio />)
    await runWith(100)
    await waitFor(() => expect(screen.getByText(/Fidelity: 100%/)).toBeTruthy())
  })

  it('renders a middling score as 42%', async () => {
    render(<ModelInquiryStudio />)
    await runWith(42)
    await waitFor(() => expect(screen.getByText(/Fidelity: 42%/)).toBeTruthy())
  })

  it('renders the same score in Arabic-Indic digits and the Arabic sign', async () => {
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    window.localStorage.setItem('language.numerals', JSON.stringify('arab'))
    render(<ModelInquiryStudio />)
    await runWith(100)
    await waitFor(() => expect(screen.getByText(/١٠٠٪/)).toBeTruthy())
  })
})
