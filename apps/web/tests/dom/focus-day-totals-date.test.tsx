/**
 * The day totals print a date, not the stored key.
 *
 * `FocusDayTotals` groups sessions by the stored local date key (`yyyy-mm-dd`), and it painted that
 * key straight into the row: "2026-12-07" under a heading that sits beside rows saying
 * "December 7, 2026". The key is a storage detail, so this render is the guard - the row reads as a
 * calendar day, and the raw key never reaches the screen.
 */
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { FocusDayTotals } from '../../src/components/focus/FocusScenePanel'

describe('FocusDayTotals', () => {
  it('names the day as a date and never prints the stored key', async () => {
    await ensureCatalog('en')
    // Local 7 December 2026, 09:05, so the day key the panel groups by is this device's own day.
    const startedAt = new Date(2026, 11, 7, 9, 5).toISOString()
    render(<FocusDayTotals sessions={[{ id: 1, startedAt, minutes: 45 }]} />)

    const row = (await screen.findByRole('list')).querySelector('li')
    const label = row?.firstElementChild?.textContent?.trim() ?? ''

    expect(label).not.toMatch(/^\d{4}-\d{2}-\d{2}$/)
    // A month name is what makes it a date to a reader, in this locale.
    expect(label).toMatch(/[A-Za-z]{3}/)
    expect(label).toContain('2026')
  })
})
