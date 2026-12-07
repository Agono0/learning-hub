/**
 * A read that failed used to be drawn as an empty answer (issue #2854).
 *
 * Six surfaces asked for something, the read threw, and the screen said there was nothing there:
 * the quick switcher said it found nothing, the exam dates page said there were no exam dates, the
 * widget preview said there was nothing to show, a rule said it had no runs, the tutor panel said
 * requests were not paused, and the reading welcome left out the library it could not read. Each
 * now says the read failed and offers the read again, and the empty copy is not shown instead.
 *
 * The reads go through the real transport, so the fetch stub below answers them by path.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/',
}))

import { QuickSwitcher } from '@/components/notes/QuickSwitcher'
import { ExamDatesStudio } from '@/components/exam-profiles/ExamDatesStudio'
import { WidgetSettingsPanel } from '@/components/WidgetSettingsPanel'
import { RulesPanel } from '@/components/automations/RulesPanel'
import { TutorStatementsNote } from '@/components/TutorStatementsNote'
import { ReadingWelcome } from '@/components/reading/ReadingWelcome'
import { OPEN_SWITCHER_EVENT } from '@/lib/on-demand-dialogs'

const rule = {
  id: 'r1',
  name: 'Notify',
  enabled: true,
  pausedReason: null,
  triggerKind: 'event',
  triggerEvent: 'quest.completed',
  conditions: [],
  actions: [],
}

/** What a path answers when it is not the one under test. */
function okBody(path: string): unknown {
  if (path === '/api/automations') return { rules: [rule] }
  if (path === '/api/automations/usage')
    return {
      limit: 100,
      unreadable: false,
      used: 0,
      periodStart: '2026-12-01T00:00:00.000Z',
      resetAt: '2027-01-01T00:00:00.000Z',
      drops: [],
      perRule: [],
      enabled: { count: 1, cap: 5, unreadable: false },
    }
  if (path === '/api/exam-dates') return { dates: [] }
  if (path === '/api/reading') return { sources: [] }
  if (path === '/api/notes') return { notes: [] }
  if (path === '/api/social/tutor-attendance') return { pause: { paused: false } }
  return {}
}

let fails: (path: string) => boolean = () => false

beforeEach(() => {
  fails = () => false
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const path = String(input).split('?')[0]!
      if (fails(path)) {
        return new Response(JSON.stringify({ error: 'boom' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response(JSON.stringify(okBody(path)), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function mount(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe('a failed read is not an empty answer', () => {
  it.each([
    ['exam dates', '/api/exam-dates', <ExamDatesStudio key="e" />],
    ['the widget preview', '/api/dashboard', <WidgetSettingsPanel key="w" />],
    ['the tutor pause', '/api/social/tutor-attendance', <TutorStatementsNote key="t" />],
    ['the reading library', '/api/reading', <ReadingWelcome key="r" />],
  ])('%s says the read failed, and offers it again', async (_name, path, ui) => {
    fails = (p) => p === path
    mount(ui)
    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent ?? '').not.toContain('boom')
    expect(within(screen.getByTestId('localized-load-failure')).getByRole('button')).toBeTruthy()
  })

  it('the quick switcher says the read failed instead of finding nothing', async () => {
    fails = (p) => p === '/api/notes'
    mount(<QuickSwitcher />)
    window.dispatchEvent(new Event(OPEN_SWITCHER_EVENT))
    await screen.findByTestId('localized-load-failure')
    expect(within(screen.getByTestId('localized-load-failure')).getByRole('button')).toBeTruthy()
  })

  it('a rule says its runs could not be read instead of having none', async () => {
    fails = (p) => p.startsWith('/api/automations/r1')
    mount(<RulesPanel t={(key: string) => key} workspaceId="ws1" />)
    fireEvent.click(await screen.findByText('l7.rules.runs'))
    await screen.findByTestId('localized-load-failure')
    expect(screen.queryByText('l7.rules.runs.none')).toBeNull()
  })

  it('shows no failure when the reads answer', async () => {
    mount(
      <>
        <ExamDatesStudio />
        <TutorStatementsNote />
      </>,
    )
    await new Promise((r) => setTimeout(r, 60))
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
