/**
 * The worklog page on an Arabic screen (#2902).
 *
 * The route had no lane at all: every word on it was an English literal, so an Arabic reader got an
 * English page with an English duration ("1h 24m") and the raw session source ("focus"). This test
 * renders the page with an Arabic translator and asserts the words a reader sees are Arabic and that
 * no catalog key reaches the screen, which is the property a lane exists for.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s3-worklog'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s3-worklog.ar'

vi.mock('@/lib/use-app-translator', async () => {
  const { createAppTranslator } = await import('@/lib/app-translator')
  return {
    useAppTranslator: () =>
      createAppTranslator('ar', 'auto', { catalogs: { ar: laneAr, en: laneEn } }),
    announceLanesLoaded: () => undefined,
  }
})
vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: () => 'ar',
  writeStoredSetting: () => undefined,
}))
vi.mock('@/lib/format', () => ({
  useAppFormatters: () => ({
    date: (d: Date) => `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`,
    time: (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`,
  }),
}))
vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  }
})
const writes = vi.hoisted(() => ({ send: vi.fn() }))
vi.mock('@/lib/transport', () => ({
  apiGet: async (path: string) =>
    path === '/api/tasks-worklog'
      ? {
          from: '2026-03-01',
          to: '2026-03-01',
          totalMs: 5_040_000,
          perDay: [{ day: '2026-03-01', totalMs: 5_040_000 }],
          perTask: [{ taskId: 7, title: 'Algebra', totalMs: 5_040_000 }],
          logCount: 2,
        }
      : {
          totalMs: 5_040_000,
          logs: [
            {
              id: 1,
              taskId: 7,
              day: '2026-03-01',
              sessionMs: 3_600_000,
              startedAt: '2026-03-01T09:15:00Z',
              source: 'focus',
            },
          ],
        },
  apiSend: (...args: unknown[]) => writes.send(...args),
  apiDownload: async () => undefined,
}))
vi.mock('@/lib/write-failure', () => ({ reportWriteFailure: () => undefined }))

import WorklogPage from '../../app/worklog/page'

const plain = (text: string): string => text.replace(/[\u2066-\u2069\u200e\u200f\u061c]/g, '')

beforeEach(() => {
  cleanup()
  writes.send.mockReset()
  writes.send.mockRejectedValue(new Error('failed'))
})
afterEach(() => cleanup())

describe('the worklog page in Arabic', () => {
  it('shows Arabic words, Arabic units and no catalog key', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <WorklogPage />
      </QueryClientProvider>,
    )

    // The rollups arrive asynchronously; wait for a word only the loaded page paints.
    await screen.findAllByText(/الجلسات|جلسة/)

    const body = plain(document.body.textContent ?? '')
    expect(body).toContain('سجل العمل')
    expect(body).toContain('لكل يوم')
    expect(body).toContain('لكل مهمة')
    // The session row: the source is a word, not the stored value, and the duration is in Arabic units.
    expect(body).toContain('تركيز')
    expect(body).toContain('س ')
    expect(body).not.toContain('focus')
    // No raw key, and no English sentence left behind.
    expect(body).not.toContain('worklog.')
    expect(body).not.toContain('Worklog')
    expect(body).not.toContain('Per day')
  })
  it('retries the exact failed delete and clears the failure on success', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <WorklogPage />
      </QueryClientProvider>,
    )
    await screen.findAllByText(/الجلسات|جلسة/)
    fireEvent.click(screen.getByRole('button', { name: /احذف|حذف/ }))
    fireEvent.click(screen.getByText(laneAr['worklog.delete.confirm']!))
    await screen.findByText(laneAr['worklog.delete.failed']!)
    writes.send.mockResolvedValue({})
    fireEvent.click(screen.getByText(laneAr['worklog.delete.retry']!))
    await waitFor(() => expect(writes.send).toHaveBeenCalledTimes(2))
    expect(writes.send.mock.calls.map((x) => x.slice(0, 2))).toEqual([
      ['/api/tasks-time/1', 'DELETE'],
      ['/api/tasks-time/1', 'DELETE'],
    ])
    await waitFor(() => expect(screen.queryByText(laneAr['worklog.delete.failed']!)).toBeNull())
  })
})
