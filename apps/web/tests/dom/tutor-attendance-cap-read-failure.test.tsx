/**
 * The tutoring cap line, when its read fails (#5662 census).
 *
 * The panel mounted with a rejecting transport is the only place this failure exists: the
 * existing tutor-attendance-panel.test.ts renders small helpers with renderToString and never
 * mounts the panel, so it could not see this at all. The cap read caught its rejection and set
 * the line to null, which reads as "no limit is set" on a tutor whose limit nobody answered for.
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

import { en as capEn } from '@learning-hub/core/i18n/catalogs/lanes/l9b-tutor-attendance'
import { TutorAttendancePanel } from '../../src/components/TutorAttendancePanel'

beforeEach(() => {
  window.localStorage.clear()
  get.mockReset()
  send.mockReset()
})
afterEach(cleanup)

const sessions = { sessions: [] }

const route = (cap: () => Promise<unknown>) =>
  get.mockImplementation((path: string) =>
    String(path).includes('tutor-negotiation') ? cap() : Promise.resolve(sessions),
  )

describe('the tutoring cap line', () => {
  it('says the limit did not load instead of looking like no limit is set', async () => {
    route(() => Promise.reject(new Error('offline')))
    render(<TutorAttendancePanel alias="ann" />)
    await act(async () => {
      await Promise.resolve()
    })

    const failure = screen.queryByTestId('localized-load-failure')
    expect(failure?.textContent ?? '').toMatch(/couldn't load the weekly limit/i)
    expect(screen.queryByText(capEn['l9.cap.none'])).toBeNull()
  })

  it('says no limit is set when that is the answer', async () => {
    route(() => Promise.resolve({ cap: null, slotsLeft: null }))
    render(<TutorAttendancePanel alias="ann" />)
    await act(async () => {
      await Promise.resolve()
    })

    expect(screen.getByText(capEn['l9.cap.none'])).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
