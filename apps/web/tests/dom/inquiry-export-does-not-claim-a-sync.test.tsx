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
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { InquiryStudio } from '../../src/components/InquiryStudio'
import { en as studiosEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'

afterEach(cleanup)

describe('the inquiry export button', () => {
  it('is off, says why, and never reports a sync', () => {
    render(<InquiryStudio />)
    // The export sits on the last tab (Causal Synthesis); open it the way a reader would.
    fireEvent.click(screen.getByText(studiosEn['s4m.inquirystudio.07']!, { exact: false }))

    const button = screen.getByText(studiosEn['s4m.inquirystudio.55']!).closest('button')!
    expect(button.disabled).toBe(true)
    expect(screen.getByText(studiosEn['s4m.inquirystudio.export-unavailable']!)).toBeTruthy()

    fireEvent.click(button)

    expect(screen.queryByText('Deck Synchronized')).toBeNull()
  })
})

describe('the inquiry export control is translated', () => {
  it('takes its label and its reason from the catalog, not from English in the markup', () => {
    const src = readFileSync(join(__dirname, '../../src/components/InquiryStudio.tsx'), 'utf8')
    expect(src).toContain("t('s4m.inquirystudio.55')")
    expect(src).toContain("t('s4m.inquirystudio.export-unavailable')")
    expect(src).not.toContain("'Export to Spaced Repetition'")
  })
})
