/**
 * Vacation mode, when the state read fails (#5662 census).
 *
 * The component returned null both while the read was in flight and after it rejected, so a read
 * that never answered made the whole switch disappear: nothing on the page said the feature
 * existed. This harness mounts the panel with a rejecting transport, which is the only place that
 * failure exists.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'

const get = vi.fn()
const send = vi.fn()

vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => get(...args),
  apiSend: (...args: unknown[]) => send(...args),
}))

import { en as vacationEn } from '@learning-hub/core/i18n/catalogs/lanes/l11b-deck-pause'
import { VacationSwitch } from '../../src/components/decks/VacationSwitch'

beforeEach(() => {
  window.localStorage.clear()
  get.mockReset()
  send.mockReset()
})
afterEach(cleanup)

const state = { ok: true, vacation: null, size: { decks: 4, cards: 120 } }

describe('the vacation switch', () => {
  it('says the state did not load instead of disappearing', async () => {
    get.mockRejectedValue(new Error('offline'))
    render(<VacationSwitch />)
    // Settle the rejection without waiting on the element, so a missing notice fails on the
    // sentence it should have said rather than on a timeout.
    await act(async () => {
      await Promise.resolve()
    })

    const failure = screen.queryByTestId('localized-load-failure')
    expect(failure?.textContent ?? '').toMatch(/couldn't load vacation mode/i)
  })

  it('draws the switch, and no failure, when the state answered', async () => {
    get.mockResolvedValue(state)
    render(<VacationSwitch />)

    expect(await screen.findByText(vacationEn['l11b.vacation.title'])).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
