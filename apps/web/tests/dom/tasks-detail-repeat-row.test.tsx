/**
 * The repeat row in the task panel (#5660, S3-47).
 *
 * `RepeatConfigDialog` was built for this panel and nothing opened it, and nothing showed a task's
 * rule: `TaskDetail` contained "repeat" zero times. The row now says what the rule is, opens the
 * dialog to create or edit it, and removes it through the config's own DELETE. The confirm says
 * out loud that removing a rule clears it on any other task sharing it, because that is invisible
 * when it happens and the DELETE does it to every referencing task.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/tasks-panels'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/tasks-panels.ar'
import { writeStoredSetting } from '@/lib/settings-store'

const h = vi.hoisted(() => ({
  apiSend: vi.fn((_url: string, _method?: string) => Promise.resolve({ ok: true })),
}))

const NONE = laneEn['taskspanels.repeat-none']!
const ADD = laneEn['taskspanels.repeat-add']!
const NEW_TITLE = laneEn['taskspanels.repeat-new-title']!
const EDIT = laneEn['taskspanels.repeat-edit']!
const REMOVE = laneEn['taskspanels.repeat-remove']!
const REMOVE_BODY = laneEn['taskspanels.repeat-remove-body']!
// The reader's date, not the stored day-key: "Nov 1, 2026" under en.
const FROM = laneEn['taskspanels.repeat-summary-from']!.replace('{date}', 'Nov 1, 2026')

const cfg = {
  id: 5,
  title: 'Sweep the inbox',
  cycle: 'w' as const,
  interval: 2,
  startDate: '2026-11-01',
  endDate: null,
  skipDates: [],
  reAnchor: 'scheduled' as const,
}

let taskRepeatCfgId: number | null = null

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => {
    if (url.startsWith('/api/tasks-repeat-cfgs/')) return Promise.resolve({ repeatCfg: cfg })
    if (url === '/api/tasks/7/attachments') return Promise.resolve({ attachments: [] })
    if (url.startsWith('/api/tasks-reminders')) return Promise.resolve({ reminders: [] })
    if (url.startsWith('/api/tasks-tags')) return Promise.resolve({ tags: [] })
    if (url.startsWith('/api/tasks-projects')) return Promise.resolve({ projects: [] })
    if (url.startsWith('/api/tasks?parentId=')) return Promise.resolve({ tasks: [] })
    if (url === '/api/tasks/7')
      return Promise.resolve({
        task: {
          id: 7,
          title: 'Renew the library card',
          notes: null,
          priority: 'none',
          estimateMs: null,
          due: null,
          dueWithTime: false,
          deadline: null,
          projectId: null,
          tagIds: [],
          repeatCfgId: taskRepeatCfgId,
        },
      })
    return Promise.resolve({})
  },
  apiSend: h.apiSend,
}))

import { TaskDetail } from '@/components/tasks/TaskDetail'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <TaskDetail taskId={7} open onClose={() => {}} />
    </QueryClientProvider>,
  )
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 50))

beforeEach(() => {
  taskRepeatCfgId = null
  h.apiSend.mockReset()
  h.apiSend.mockImplementation((_url: string, _method?: string) => Promise.resolve({ ok: true }))
})

afterEach(cleanup)

describe('the repeat row', () => {
  it('says a task does not repeat and opens the dialog to create a rule', async () => {
    mount()
    expect(await screen.findByText(NONE)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: ADD }))
    expect(await screen.findByText(NEW_TITLE)).toBeTruthy()
  })

  it('summarises the rule a task already has', async () => {
    taskRepeatCfgId = 5
    mount()
    const from = await screen.findByText(FROM, { exact: false })
    expect(from.textContent).toContain('from Nov 1, 2026')
    // The stored key never reaches the screen.
    expect(from.textContent).not.toContain('2026-11-01')
    expect(screen.getByRole('button', { name: EDIT })).toBeTruthy()
  })

  it('says a shared rule is cleared elsewhere before it removes one', async () => {
    taskRepeatCfgId = 5
    mount()
    fireEvent.click(await screen.findByRole('button', { name: REMOVE }))
    await settle()
    expect(h.apiSend).not.toHaveBeenCalled()
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(REMOVE_BODY)).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: REMOVE }))
    await waitFor(() => expect(h.apiSend).toHaveBeenCalledTimes(1))
    expect(h.apiSend.mock.calls[0][0]).toBe('/api/tasks-repeat-cfgs/5')
    expect(h.apiSend.mock.calls[0][1]).toBe('DELETE')
  })
})

describe('the repeat row on an Arabic page', () => {
  afterEach(() => {
    writeStoredSetting('language.locale', 'en')
  })

  it('says the rule date in the reader\'s language, never as the stored day-key', async () => {
    writeStoredSetting('language.locale', 'ar')
    taskRepeatCfgId = 5
    mount()
    // The Arabic sentence around the date, from the catalog: "من {date}".
    const prefix = laneAr['taskspanels.repeat-summary-from']!.split('{date}')[0]!
    const leaf = () =>
      Array.from(document.querySelectorAll('span, p, div'))
        .filter((el) => el.children.length === 0)
        .map((el) => el.textContent ?? '')
        .find((text) => text.includes('٢٠٢٦'))
    await waitFor(() => expect(leaf()).toBeTruthy())
    const line = leaf()!
    // One line: the Arabic sentence, then the date in the reader's digits.
    expect(line).toContain(prefix.trim())
    expect(line).toContain('٢٠٢٦')
    // And the stored day-key never reaches the screen.
    expect(line).not.toContain('2026-11-01')
  })
})
