/**
 * The inquiry studio's export button does not claim a sync that never happened (#2480).
 *
 * `InquiryStudio.tsx` is 684 lines with no `apiGet`, no `apiSend` and no `fetch`: the studio has no
 * request of its own, and no export endpoint exists for inquiries (`apps/web/app/api` has export
 * routes for cards, decks, curricula, capture items and databases, none for this studio). The button
 * was wired to `setIsExported(true)` and relabelled itself "Deck Synchronized", so the screen told a
 * learner their calibrated cards had reached the review decks when nothing had left the page.
 *
 * It now stays disabled and says why. On the base this test fails twice: the button is enabled, and
 * the click turns its label into "Deck Synchronized".
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { InquiryStudio } from '../../src/components/InquiryStudio'

afterEach(cleanup)

describe('the inquiry export button', () => {
  it('is off, says why, and never reports a sync', () => {
    render(<InquiryStudio />)

    // The cards and their export live on the fourth tab, so the studio opens on the workbench and
    // the button is not on screen until that tab is chosen.
    fireEvent.click(screen.getByText('4. Causal Law & Cards'))

    const button = screen.getByText('Export to Spaced Repetition').closest('button')!
    expect(button.disabled).toBe(true)
    expect(screen.getByText(/nothing here reaches the review decks/)).toBeTruthy()

    fireEvent.click(button)

    expect(screen.queryByText('Deck Synchronized')).toBeNull()
  })
})
