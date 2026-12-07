/**
 * A failed calibration read is not "you have no calibration yet" (#2854).
 *
 * The page asks the fact bank for two things in one effect: the lint issues and the calibration
 * report over the stored attempt points. The lint failure already kept its error and rendered the
 * localized load failure. The calibration failure was caught and turned into `null`, the same value
 * as "not enough points yet", so the panel simply did not draw - a reader with a broken request
 * saw a screen that never got its numbers and no sign that anything went wrong.
 *
 * The two states are separate now: no report still draws nothing, a failed read draws the load
 * failure with a retry. This is a render test against a stubbed transport; no browser and no
 * Arabic render were run.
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

import ElaborativeInterrogationPage from '../../app/elaborative-interrogation/page'

const KEY = 'lh.ei.v1'

const saved = {
  facts: [{ id: 'f1', question: 'Why does spacing work?', answer: 'Because recall is effortful.' }],
  states: [],
  points: [{ predicted: 60, actual: 80 }],
}

const queue = { queue: [], summary: { facts: 1, attempted: 1, due: 1, meanBest: 70, deep: 0 } }

function stubTransport(fail: 'calibration' | 'none') {
  stub.send.mockImplementation((_url: string, _method: string, body?: { action?: string }) => {
    const action = body?.action
    if (action === 'lint') return Promise.resolve({ issues: [] })
    if (action === 'queue') return Promise.resolve(queue)
    if (action === 'calibration') {
      return fail === 'calibration'
        ? Promise.reject(new Error('500 from the fact bank'))
        : Promise.resolve({
            report: { n: 1, meanBias: 20, bias: 'overconfident', mae: 20, advice: '' },
          })
    }
    return Promise.resolve({})
  })
}

describe('elaborative interrogation calibration', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem(KEY, JSON.stringify(saved))
    stub.send.mockReset()
  })
  afterEach(() => {
    cleanup()
    localStorage.clear()
  })

  it('draws the calibration numbers when the read succeeds', async () => {
    stubTransport('none')
    render(<ElaborativeInterrogationPage />)
    expect(await screen.findByText(/Calibration over 1 attempt/)).toBeTruthy()
  })

  it('says the calibration did not load instead of drawing as if there were none', async () => {
    stubTransport('calibration')
    render(<ElaborativeInterrogationPage />)
    // The translator is stubbed, so the title shows the key it was handed: the noun this panel
    // names when the numbers do not arrive.
    expect(await screen.findByText(/failure\.what\.metrics/)).toBeTruthy()
    expect(screen.getByText('s4.el.shared.loadFailure.tryAgain')).toBeTruthy()
    expect(screen.queryByText(/Calibration over/)).toBeNull()
  })
})
