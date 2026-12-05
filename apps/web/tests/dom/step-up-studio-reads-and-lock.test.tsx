/**
 * /step-up reads once per typed id, and a locked row can be opened (#2568).
 *
 * Before: every keystroke in the session box sent one GET per action (eleven), and the row button
 * was disabled when the action was locked while the lock card only renders for the open row, so
 * the card could never be seen. After: the id is read once typing stops, and a locked row opens.
 * Both tests fail if the component is put back (code reading of the diff; never executed locally).
 */
import React from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { STEP_UP_ACTIONS } from '@learning-hub/core/auth/index'

const stub = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string) => key,
  }),
}))

import { SESSION_READ_DELAY_MS, StepUpStudio } from '../../src/components/StepUpStudio'

const locked = {
  required: true,
  allowed: false,
  reason: 'locked' as const,
  minutesLeft: null,
  lockedUntil: '2026-12-05T12:30:00.000Z',
  attemptsLeft: 0,
}

beforeEach(() => {
  vi.useFakeTimers()
  stub.get.mockReset()
  stub.get.mockResolvedValue(locked)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('StepUpStudio', () => {
  it('sends one request per action for a typed id, not one per keystroke', async () => {
    render(<StepUpStudio />)
    const box = screen.getByPlaceholderText('stepup.pick.sessionPlaceholder')
    for (const value of ['s', 'se', 'ses', 'sess', 'sessi']) {
      fireEvent.change(box, { target: { value } })
      await act(async () => {
        await vi.advanceTimersByTimeAsync(SESSION_READ_DELAY_MS / 4)
      })
    }
    expect(stub.get).not.toHaveBeenCalled()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_READ_DELAY_MS)
    })
    expect(stub.get).toHaveBeenCalledTimes(STEP_UP_ACTIONS.length)
    expect(stub.get.mock.calls.every((c) => String(c[0]).includes('sessionId=sessi'))).toBe(true)
  })

  it('opens the lock card for a locked action', async () => {
    render(<StepUpStudio />)
    fireEvent.change(screen.getByPlaceholderText('stepup.pick.sessionPlaceholder'), {
      target: { value: 'sess-1' },
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_READ_DELAY_MS + 10)
    })
    const buttons = screen.getAllByText('stepup.submit').map((n) => n.closest('button')!)
    expect(buttons[0]!.disabled).toBe(false)
    fireEvent.click(buttons[0]!)
    expect(screen.getByText('stepup.locked.title')).toBeTruthy()
  })
})
