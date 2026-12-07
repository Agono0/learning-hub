/**
 * The timer offered a start before it knew whether a session was already open.
 *
 * The page reads a week of sessions to find one still open (`openQuery`), and the start form used to
 * render regardless: while that read was pending, and after it failed, the form was there to press.
 * A second session on top of a running one is exactly what the resume logic exists to prevent, so
 * the form is now held back until the read answers, with the shared failure notice and its retry in
 * its place when it does not.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppTranslator } from '@/lib/app-translator'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn(async () => ({})) }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return { ...actual, apiGet: stub.get, apiSend: stub.send }
})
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

const t = createAppTranslator('en', 'latn')

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <StudyTimerPage />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('the start form', () => {
  it('is not offered when the open-session read failed, and the failure says why', async () => {
    stub.get.mockRejectedValue(new Error('Request failed (500)'))
    mount()

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(t.t('failure.what.studySessions'))
    expect(screen.queryByText(t.t('l6.studyTimer.start'))).toBeNull()
  })

  it('is not offered while that read is still in flight', async () => {
    stub.get.mockReturnValue(new Promise(() => {}))
    mount()

    // The read never settles, so nothing but the placeholder can appear.
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(screen.queryByText(t.t('l6.studyTimer.start'))).toBeNull()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
