/**
 * The task summary table on an Arabic screen (S3-46 component, worklog mount).
 *
 * Both captions, the six column headers, the empty state and the two id fallbacks
 * were English literals inside the component, so an Arabic worklog printed English
 * words over an Arabic page. This renders the table with an Arabic translator and
 * asserts the words come from the lane, the id fallbacks still carry the id, and no
 * key reaches the screen.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/tasks-panels'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/tasks-panels.ar'
// The component formats its durations through this lane (its surface module registers
// both), so a mount that carries only the words lane prints `unit.duration.*` as keys.
import { en as unitsEn } from '@learning-hub/core/i18n/catalogs/lanes/u1-duration-units'
import { ar as unitsAr } from '@learning-hub/core/i18n/catalogs/lanes/u1-duration-units.ar'

vi.mock('@/lib/use-app-translator', async () => {
  const { createAppTranslator } = await import('@/lib/app-translator')
  return {
    useAppTranslator: () =>
      createAppTranslator('ar', 'auto', {
        catalogs: { ar: { ...laneAr, ...unitsAr }, en: { ...laneEn, ...unitsEn } },
      }),
    announceLanesLoaded: () => undefined,
  }
})

import {
  TaskSummaryTable,
  type SummaryTask,
} from '../../src/components/tasks/TaskSummaryTable'

const task = (over: Partial<SummaryTask> = {}): SummaryTask => ({
  id: 1,
  title: 'Write docs',
  projectId: null,
  parentId: null,
  ...over,
})

const log = (taskId: number, sessionMs: number) => ({
  id: taskId * 100,
  taskId,
  day: '2026-11-21',
  sessionMs,
  startedAt: null,
  source: 'manual' as const,
  createdAt: '2026-11-21T00:00:00.000Z',
})

afterEach(cleanup)

/** The rendered words, captions included (they are sr-only, not absent). */
const renderTable = (props: {
  tasks: SummaryTask[]
  logs: ReturnType<typeof log>[]
  projectNames: Map<number, string>
}): string => {
  const { container } = render(React.createElement(TaskSummaryTable, props))
  return container.textContent ?? ''
}

/**
 * A catalog template with its `{id}` argument read as "any run of digits". The
 * translator wraps a number in FSI/PDI isolates and renders it in the locale's
 * numerals, so the argument is any run of ASCII or Arabic-Indic digits with the
 * isolates optional around it.
 */
const templateAsPattern = (template: string): RegExp => {
  const parts = template.split('{id}').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return new RegExp(parts.join('[\u2068\u2069]*[0-9\u0660-\u0669]+[\u2068\u2069]*'))
}

const HEADERS = [
  'taskspanels.summary.task',
  'taskspanels.summary.sessions',
  'taskspanels.summary.tracked',
  'taskspanels.summary.share',
  'taskspanels.summary.project',
  'taskspanels.summary.taskCount',
] as const

describe('TaskSummaryTable on an Arabic screen', () => {
  it('says both captions and every column header in Arabic', () => {
    const text = renderTable({
      tasks: [task({ id: 2, title: 'Actual work', projectId: 7 })],
      logs: [log(2, 60_000)],
      projectNames: new Map([[7, 'Docs project']]),
    })
    expect(text).toContain(laneAr['taskspanels.summary.tasksCaption'])
    expect(text).toContain(laneAr['taskspanels.summary.projectsCaption'])
    for (const key of HEADERS) {
      expect(text).toContain(laneAr[key])
      expect(text).not.toContain(laneEn[key])
    }
  })

  it('keeps the id in both fallbacks and names the empty project bucket in Arabic', () => {
    // An unknown task id and a log whose task has no project row: the two fallbacks
    // and the null project bucket are the paths a deleted row takes.
    const text = renderTable({
      tasks: [task({ id: 2, title: 'Actual work', projectId: 7 })],
      logs: [log(2, 60_000), log(99, 1_000)],
      // No project name for id 7: the row falls back to the id. The unknown log's
      // task has no project at all, which is the null bucket.
      projectNames: new Map(),
    })
    expect(text).toMatch(templateAsPattern(laneAr['taskspanels.summary.taskFallback']))
    expect(text).toMatch(templateAsPattern(laneAr['taskspanels.summary.projectFallback']))
    expect(text).toContain(laneAr['taskspanels.summary.noProject'])
    expect(text).not.toContain(laneEn['taskspanels.summary.noProject'])
  })

  it('says the empty state in Arabic when the window has no sessions', () => {
    const text = renderTable({ tasks: [task()], logs: [], projectNames: new Map() })
    expect(text).toContain(laneAr['taskspanels.summary.empty'])
    expect(text).not.toContain(laneEn['taskspanels.summary.empty'])
  })

  it('leaves no catalog key on the screen', () => {
    const text = renderTable({
      tasks: [task({ id: 2, title: 'Actual work', projectId: 7 })],
      logs: [log(2, 60_000), log(99, 1_000)],
      projectNames: new Map(),
    })
    expect(text).not.toContain('taskspanels.')
  })
})
