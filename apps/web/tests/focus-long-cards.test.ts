/**
 * Unit C4 lane B, the two long-session cards, mounted.
 *
 * The core test (packages/core/tests/focus-long-surface.test.ts) pins the rules; this one pins that
 * the rules reach a person. It renders both cards and asserts the words a reviewer looks for, and
 * it reads the /focus page to prove the cards are mounted there - a card that exists but is imported
 * nowhere renders nothing at all, and this box has no apps/web typecheck verdict to catch that.
 */
import { describe, expect, it, vi } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: (key: string) =>
    key === 'language.locale' ? 'en' : key === 'language.numerals' ? 'auto' : undefined,
}))

vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.resolve({ sessions: [] }),
  apiSend: () => Promise.resolve({ session: { id: 1 } }),
  HubApiError: class extends Error {},
}))

const { LongSessionStudio } = await import('../src/components/focus/LongSessionStudio')
const { SessionReportPanel } = await import('../src/components/focus/SessionReportPanel')

const wrap = (element: React.ReactElement): string =>
  renderToString(
    React.createElement(
      QueryClientProvider,
      { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
      element,
    ),
  ).replace(/<!-- -->/g, '')

describe('the long-session card', () => {
  it('renders the plan, the presets, the start action and the shared-display rules', () => {
    const html = wrap(React.createElement(LongSessionStudio))
    expect(html).toContain('Long sessions')
    expect(html).toContain('Session length')
    expect(html).toContain('45 min')
    expect(html).toContain('Start session')
    expect(html).toContain('Shared display')
    expect(html).toContain('The timer is shared. The wall clock is not synchronised.')
    expect(html).toContain('Recorded: the session start and end.')
  })
})

describe('the session report card', () => {
  it('renders its own heading rather than nothing', () => {
    const html = wrap(React.createElement(SessionReportPanel))
    expect(html).toContain('Session report')
  })
})

describe('the /focus page mounts both cards', () => {
  const page = readFileSync(join(WEB, 'app', 'focus', 'page.tsx'), 'utf8')

  it('imports both cards', () => {
    expect(page).toContain("from '@/components/focus/LongSessionStudio'")
    expect(page).toContain("from '@/components/focus/SessionReportPanel'")
  })

  it('renders both cards', () => {
    expect(page).toContain('<LongSessionStudio />')
    expect(page).toContain('<SessionReportPanel />')
  })
})
