/**
 * The worklog route carries the lanes its summary table paints (S3-46 mount).
 *
 * The route renders `TaskSummaryTable` (src/components/tasks), whose captions and column headers
 * come from `tasks-panels` and whose durations come from `u1-duration-units` through
 * `formatDurationMs`. The route's manifest named neither, so the list that `ensureLanes` reads
 * described only the lanes the page's own `t()` calls name, and the two the table paints arrived
 * as a side effect of a component in another directory. This mounts the page with all four of the
 * manifest's catalogs and asserts the table paints words and units, then holds the manifest itself:
 * dropping either lane fails here.
 *
 * `apps/web/tests/dom/worklog-page-ar.test.tsx` cannot notice a missing lane: it builds its
 * translator from the `s3-worklog` maps alone, so its page renders whatever catalogs the test hands
 * it and a lane absent from the route is absent from that test's world too.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ar as s3Ar } from '@learning-hub/core/i18n/catalogs/lanes/s3-worklog.ar'
import { ar as tasksAr } from '@learning-hub/core/i18n/catalogs/lanes/tasks-panels.ar'

vi.mock('@/lib/use-app-translator', async () => {
  const { createAppTranslator } = await import('@/lib/app-translator')
  const [s3, s3Ar, failure, failureAr, tasks, tasksAr, units, unitsAr] = await Promise.all([
    import('@learning-hub/core/i18n/catalogs/lanes/s3-worklog'),
    import('@learning-hub/core/i18n/catalogs/lanes/s3-worklog.ar'),
    import('@learning-hub/core/i18n/catalogs/lanes/failure-what'),
    import('@learning-hub/core/i18n/catalogs/lanes/failure-what.ar'),
    import('@learning-hub/core/i18n/catalogs/lanes/tasks-panels'),
    import('@learning-hub/core/i18n/catalogs/lanes/tasks-panels.ar'),
    import('@learning-hub/core/i18n/catalogs/lanes/u1-duration-units'),
    import('@learning-hub/core/i18n/catalogs/lanes/u1-duration-units.ar'),
  ])
  return {
    useAppTranslator: () =>
      createAppTranslator('ar', 'auto', {
        catalogs: {
          ar: { ...s3Ar.ar, ...failureAr.ar, ...tasksAr.ar, ...unitsAr.ar },
          en: { ...s3.en, ...failure.en, ...tasks.en, ...units.en },
        },
      }),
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
vi.mock('@/lib/transport', () => ({
  apiGet: async (path: string) => {
    if (path === '/api/tasks-worklog') {
      return {
        from: '2026-03-01',
        to: '2026-03-01',
        totalMs: 120_000,
        perDay: [{ day: '2026-03-01', totalMs: 120_000 }],
        // One leaf task with a project: the summary table paints both of its tables.
        perTask: [
          { taskId: 7, title: 'Algebra', projectId: 3, parentId: null, totalMs: 120_000 },
        ],
        logCount: 1,
      }
    }
    if (path === '/api/tasks-projects') return { projects: [{ id: 3, title: 'Math' }] }
    return {
      totalMs: 120_000,
      logs: [
        {
          id: 1,
          taskId: 7,
          day: '2026-03-01',
          sessionMs: 120_000,
          startedAt: '2026-03-01T09:15:00Z',
          source: 'focus',
        },
      ],
    }
  },
  apiSend: async () => undefined,
  apiDownload: async () => undefined,
}))
vi.mock('@/lib/write-failure', () => ({ reportWriteFailure: () => undefined }))

import WorklogPage from '../../app/worklog/page'
import { APP_WORKLOG_LANES } from '../../app/worklog/worklog-lanes'

const plain = (text: string): string => text.replace(/[\u2066-\u2069\u200e\u200f\u061c]/g, '')

beforeEach(cleanup)
afterEach(cleanup)

describe('the worklog route and the lanes its summary table paints', () => {
  it('names both of those lanes in its manifest', () => {
    // The manifest is what `ensureLanes` reads for this route, so a lane missing here is a lane the
    // route asks nothing for. The list is also held sorted by surface-lane-manifests.test.ts.
    expect([...APP_WORKLOG_LANES]).toEqual([
      'failure-what',
      's3-worklog',
      'tasks-panels',
      'u1-duration-units',
    ])
  })

  it('paints the summary table in Arabic words and Arabic units', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <WorklogPage />
      </QueryClientProvider>,
    )

    // The rollups arrive asynchronously; wait for a word only the loaded page paints.
    await screen.findAllByText(/الجلسات|جلسة/)

    const body = plain(document.body.textContent ?? '')
    // tasks-panels: the captions and the four headers the table draws.
    expect(body).toContain(tasksAr['taskspanels.summary.task'])
    expect(body).toContain(tasksAr['taskspanels.summary.sessions'])
    expect(body).toContain(tasksAr['taskspanels.summary.tracked'])
    expect(body).toContain(tasksAr['taskspanels.summary.share'])
    // u1-duration-units: a spelled-out Arabic unit, not a Latin symbol and not the key.
    expect(body).toMatch(/دقيق/)
    // Neither lane's keys reach the screen.
    expect(body).not.toContain('taskspanels.')
    expect(body).not.toContain('unit.duration.')
    // The route's own lane still paints.
    expect(body).toContain(s3Ar['worklog.title'])
  })
})
