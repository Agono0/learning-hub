/**
 * The /boards custom-view builder speaks the reader's language (#5198).
 *
 * The page was keyed in #3248 and the board itself reads the catalog, but the builder that creates
 * custom views still drew six rule chips from English literals typed into `PRESET_CHIPS`. The copy
 * for all six was already in both catalogs (`boards.preset.*`), so an Arabic account met an Arabic
 * board and an English builder on the same screen.
 *
 * The assertions are the Arabic words the catalog resolves, not the keys: a key on screen would be
 * just as wrong as an English literal.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { ar } from '@learning-hub/core/i18n/catalogs/ar'
import { en } from '@learning-hub/core/i18n/catalogs/en'

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: vi.fn(async (path: string) => {
      if (path.startsWith('/api/tasks-tags')) return { tags: [] }
      if (path.startsWith('/api/tasks-projects')) return { projects: [] }
      if (path.startsWith('/api/tasks')) return { tasks: [] }
      return {}
    }),
    apiSend: vi.fn(async () => ({})),
  }
})

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/boards',
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('next/link', () => ({
  default: ({ children }: { children?: React.ReactNode }) => <a>{children}</a>,
}))
vi.mock('@/components/tasks/AddTaskBar', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return { ...actual, AddTaskBar: () => <div data-testid="add-task-bar" /> }
})

import BoardsPage from '../../app/boards/page'

/** The six rule chips, in the order PRESET_CHIPS renders them. */
const CHIP_KEYS = [
  'boards.preset.high',
  'boards.preset.medium',
  'boards.preset.overdue',
  'boards.preset.week',
  'boards.preset.someday',
  'boards.preset.done',
] as const

async function openCustomTab(): Promise<void> {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  render(
    <QueryClientProvider client={client}>
      <BoardsPage />
    </QueryClientProvider>,
  )
  fireEvent.click(await screen.findByRole('tab', { name: ar['boards.tab.custom'] }))
  await screen.findByLabelText(ar['boards.view.name'])
}

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(cleanup)

it('renders every rule chip from the Arabic catalog', async () => {
  await openCustomTab()

  for (const key of CHIP_KEYS) {
    expect(screen.getByText(ar[key])).toBeTruthy()
  }
})

it('leaves no English chip label in the builder', async () => {
  await openCustomTab()

  const text = document.body.textContent ?? ''
  // The English side of the same keys: what these chips rendered before they were keyed. Read from
  // the catalog so editing the copy moves the assertion with it.
  for (const key of CHIP_KEYS) {
    expect(text).not.toContain(en[key])
  }
})
