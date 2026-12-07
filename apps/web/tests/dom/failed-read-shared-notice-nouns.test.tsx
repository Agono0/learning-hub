/**
 * Two more panels that hand-rolled a failure line with no retry, and the nouns they needed.
 *
 * `LocalizedLoadFailure` asks for the thing that did not load, already translated, so a panel whose
 * catalog only had a failure *sentence* cannot draw it without a noun. Both of these now supply one
 * from the `failure.what.*` lane: the ambient scenes and the planner. Each case asserts the notice,
 * the noun and that the retry issues the read again.
 *
 * `TaskPlannerBoard` also printed its failure in English inside an Arabic-capable page; the notice
 * takes the panel's language, so that sentence is gone with the hand-rolled element.
 *
 * This mounts the real panels against a stubbed transport; no browser and no Arabic render were run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const h = vi.hoisted(() => ({ apiGet: vi.fn() }))

vi.mock('@/lib/transport', () => ({
  apiGet: h.apiGet,
  apiSend: vi.fn(async () => ({ ok: true })),
}))

import { SceneSwitcherBody } from '@/components/ambient/SceneSwitcherBody'
import { TaskPlannerBoard } from '@/components/tasks/TaskPlannerBoard'

function mount(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

/** How many times one read was issued: a panel can hold several, and the retry belongs to one. */
const reads = (path: string) => h.apiGet.mock.calls.filter(([p]) => p === path).length

beforeEach(() => {
  h.apiGet.mockReset()
})

afterEach(() => {
  cleanup()
})

describe('a panel that had only a sentence supplies a noun instead', () => {
  it('SceneSwitcherBody names the ambient scenes and retries that read', async () => {
    h.apiGet.mockRejectedValue(new Error('offline'))
    mount(<SceneSwitcherBody onSelect={() => {}} />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.ambientScenes']!)
    expect(reads('/api/scenes')).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads('/api/scenes')).toBe(2))
  })

  it('TaskPlannerBoard names the planner and retries that read', async () => {
    h.apiGet.mockRejectedValue(new Error('offline'))
    mount(<TaskPlannerBoard />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.taskPlanner']!)
    expect(reads('/api/tasks-planner?days=7')).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads('/api/tasks-planner?days=7')).toBe(2))
  })
})
