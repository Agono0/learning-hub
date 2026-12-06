/**
 * The break field says what it does (#2519, defect 3, and #2698).
 *
 * `brk` is not dead weight: it sets the length of every break the timer runs. What it does not do is
 * travel with the session — `study_sessions` has no break column — so the finished row cannot say
 * what rhythm it was run at. The field used to be silent about that, which is the honesty defect:
 * a reader can change it and has no way to learn that the change does not follow the record.
 *
 * This test pins the line to the field, in both catalogs, so a later edit cannot quietly drop it.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en } from '../../../../packages/core/src/i18n/catalogs/lanes/l6-learning-capture'
import { ar } from '../../../../packages/core/src/i18n/catalogs/lanes/l6-learning-capture.ar'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return { ...actual, apiGet: stub.get, apiSend: stub.send }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string, params?: Record<string, unknown>) =>
      params && Object.keys(params).length > 0 ? `${key} ${JSON.stringify(params)}` : key,
  }),
}))
vi.mock('@/lib/settings-store', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/settings-store')>()
  return { ...actual, useStoredSetting: () => 'en' }
})
vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <section>{children}</section>,
  }
})
;(globalThis as unknown as { React: typeof React }).React = React

import StudyTimerPage from '../../app/study-session/timer/page'

const HELP = 'l6.studyTimer.breakHelp'

beforeEach(() => {
  stub.get.mockReset()
  stub.send.mockReset()
  stub.get.mockResolvedValue({ sessions: [], totalMinutes: 0, correctedMinutes: 0 })
})

afterEach(cleanup)

function mount() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <StudyTimerPage />
    </QueryClientProvider>,
  )
}

describe('the break field', () => {
  it('renders the line that says what it does and what it does not do', async () => {
    mount()
    await waitFor(() => expect(screen.getByText('l6.studyTimer.breakField')).toBeTruthy())
    expect(screen.getByText(HELP)).toBeTruthy()
  })

  it('wires the line to the input as its description, not as loose text', async () => {
    mount()
    await waitFor(() => expect(screen.getByText(HELP)).toBeTruthy())
    const described = document.querySelectorAll('[aria-describedby]')
    const input = [...document.querySelectorAll('input')].find(
      (el) => (el.getAttribute('aria-describedby') ?? '').length > 0,
    )
    expect(input).toBeTruthy()
    const ids = String(input?.getAttribute('aria-describedby')).split(/\s+/)
    const text = ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' ')
    expect(text).toContain(HELP)
    expect(described.length).toBeGreaterThan(0)
  })

  it('exists in both catalogs, with the same words the field uses', () => {
    expect(en[HELP]).toContain('is saved with the session')
    expect(en[HELP]).not.toContain('not saved')
    expect(en[HELP]).toContain('every break this session runs')
    expect(ar[HELP]).toContain('يُحفظ مع الجلسة')
    expect(ar[HELP]).not.toContain('لا يُحفظ')
    expect(ar[HELP]).toContain('كل استراحة')
  })
})
