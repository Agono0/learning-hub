/**
 * A failed pause read is not "no pause is scheduled" (#2854).
 *
 * The note above the tutor list reads the current pause window so it can say a request is on hold.
 * The catch turned a failure into `null`, the same value as "not paused", so a learner whose read
 * broke was told nothing and saw a panel that looked like a clean record. The two states are
 * separate now: no pause still draws nothing, a failed read draws the load failure.
 *
 * Render test against a stubbed transport; no browser and no Arabic render were run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string, params?: Record<string, unknown>) =>
      params && Object.keys(params).length > 0 ? `${key} ${JSON.stringify(params)}` : key,
  }),
}))

import { TutorStatementsNote } from '../../src/components/TutorStatementsNote'

describe('tutor statements pause read', () => {
  beforeEach(() => {
    localStorage.clear()
    stub.get.mockReset()
  })
  afterEach(() => {
    cleanup()
    localStorage.clear()
  })

  it('draws nothing extra when there is no pause to report', async () => {
    stub.get.mockResolvedValue({ pause: { paused: false } })
    render(<TutorStatementsNote locale="en" />)
    await screen.findByTestId('tutor-statements')
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
    expect(screen.queryByTestId('request-pause')).toBeNull()
  })

  it('says the pause did not load instead of drawing as if none were scheduled', async () => {
    stub.get.mockRejectedValue(new Error('500 from tutor attendance'))
    render(<TutorStatementsNote locale="en" />)
    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByTestId('request-pause')).toBeNull()
  })
})
