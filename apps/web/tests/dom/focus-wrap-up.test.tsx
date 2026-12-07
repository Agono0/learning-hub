/**
 * The end of a focus session, driven: an interrupted session offers the minutes it did not use and
 * starts nothing unless that is pressed; a restored session says so, and says when its scene is
 * gone; auto-pause off is posted and said once; the third interruption of a local day earns the
 * neutral note once (F3, F4, F10 / AMB-1605, AMB-2900, AMB-2906).
 *
 * The component is the real one. Only the transport, the audio graph and the page's callbacks are
 * stood in for.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { FocusSession, defaultSessionDraft } from '@learning-hub/core/focus/session'
import { dayKey } from '@learning-hub/core/streaks'

const net = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))
vi.mock('@/lib/audio-graph', () => ({
  getSharedAudioContext: vi.fn(async () => ({ state: 'running' })),
  getMasterGain: vi.fn(async () => ({})),
}))
vi.mock('@/lib/transport', () => ({ apiGet: net.apiGet, apiSend: net.apiSend }))

// The lane's keys are not in the merged catalog until the orchestra registers the lane, so the
// translator reads both: the test asserts the words a person reads, not a dotted key.
vi.mock('@/lib/use-app-translator', async () => {
  const merged = await import('@learning-hub/core/i18n/catalogs/en')
  const lane = await import('@learning-hub/core/i18n/catalogs/lanes/foc-end')
  const wiring = await import('@learning-hub/core/i18n/catalogs/lanes/c4c-focus-wiring')
  const table: Record<string, string> = {
    ...(merged.en as Record<string, string>),
    ...wiring.en,
    ...lane.en,
  }
  const { formatMessage, hasMessageBlock } = await import('@learning-hub/core/i18n/plural')
  // A plural template goes through the real renderer: a plain `{name}` fill leaves the block on the
  // screen as its own source, so an assertion about a sentence that carries a count could never
  // pass, and would never fail for the reason it claims either.
  const fill = (template: string, vars?: Record<string, unknown>) =>
    hasMessageBlock(template)
      ? formatMessage(template, (vars ?? {}) as Record<string, string | number>, 'en')
      : template.replace(/\{(\w+)\}/g, (_, k) => String(vars?.[k] ?? ''))
  return {
    useAppTranslator: () => ({
      t: (key: string, vars?: Record<string, unknown>) => fill(table[key] ?? key, vars),
      dir: 'ltr',
    }),
  }
})

const { FocusLifecycle } = await import('../../src/components/focus/FocusLifecycle')
const { saveSessionState } = await import('../../src/lib/focus-session-store')

type LifecycleProps = React.ComponentProps<typeof FocusLifecycle>

const HOUR = 3600_000
const T0 = Date.UTC(2026, 5, 10, 9, 0, 0)

/** A session saved 12 focused minutes into 25, as the 15 s writer would have left it. */
const seedSaved = (draftPatch: Record<string, unknown> = {}, savedAtMs = T0 + 12 * 60_000) => {
  let clock = T0
  const draft = { ...defaultSessionDraft(), plannedMinutes: 25, ...draftPatch }
  const machine = new FocusSession(draft, () => clock)
  machine.start()
  clock = savedAtMs
  window.localStorage.setItem('language.locale', JSON.stringify('en'))
  saveSessionState(window.localStorage, {
    draft,
    snapshot: machine.snapshot(),
    interruptions: { count: 0, totalAwaySeconds: 0, longestAwaySeconds: 0 },
  })
}

const props = (overrides: Partial<LifecycleProps> = {}): LifecycleProps => ({
  minutes: 25,
  task: '',
  locale: 'en',
  legacyRunning: true,
  onRequestLegacyStart: vi.fn(),
  onRequestLegacyEnd: vi.fn(),
  onExtendLegacyTimer: vi.fn(),
  ...overrides,
})

const mount = (p: LifecycleProps) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const ui = (next: LifecycleProps) => (
    <QueryClientProvider client={client}>
      <FocusLifecycle {...next} />
    </QueryClientProvider>
  )
  const utils = render(ui(p))
  return { ...utils, again: (next: LifecycleProps) => utils.rerender(ui(next)) }
}

/** The page's record post, as the lifecycle sent it. */
const posted = () =>
  net.apiSend.mock.calls.find((c) => c[0] === '/api/sessions' && c[1] === 'POST')?.[2] as
    Record<string, unknown> | undefined

beforeEach(() => {
  window.localStorage.clear()
  net.apiGet.mockImplementation(async (url: string) =>
    url.startsWith('/api/scenes') ? { scenes: [] } : { sessions: [], notes: [] },
  )
  net.apiSend.mockResolvedValue({ session: { id: 'rec-1' } })
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(T0 + 13 * HOUR)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('a session closed after the restore window (F4, F10)', () => {
  it('says it was interrupted and offers the 13 minutes it did not use, starting nothing', async () => {
    seedSaved()
    const p = props()
    mount(p)
    await waitFor(() => expect(screen.getByText('This session was interrupted.')).toBeTruthy())
    expect(screen.getByText('13 of the planned minutes are left.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start the remaining 13 min' })).toBeTruthy()
    // Nothing is preselected or focused, and the action row is still the only other set of buttons.
    expect(document.activeElement?.tagName).not.toBe('BUTTON')
    expect(p.onRequestLegacyStart).not.toHaveBeenCalled()
  })

  it('starts exactly the remaining length when the offer is pressed', async () => {
    seedSaved()
    const p = props()
    mount(p)
    const press = await screen.findByRole('button', { name: 'Start the remaining 13 min' })
    await act(async () => {
      fireEvent.click(press)
    })
    await waitFor(() => expect(p.onRequestLegacyStart).toHaveBeenCalledTimes(1))
    expect(p.onRequestLegacyStart).toHaveBeenCalledWith(
      expect.objectContaining({ plannedMinutes: 13 }),
    )
  })

  it('closes and starts nothing when the answer is No', async () => {
    seedSaved()
    const p = props()
    mount(p)
    const no = await screen.findByRole('button', { name: 'No' })
    await act(async () => {
      fireEvent.click(no)
    })
    expect(p.onRequestLegacyStart).not.toHaveBeenCalled()
    expect(screen.queryByText('13 of the planned minutes are left.')).toBeNull()
  })

  it('ends with the restored line once, and no scene line while the scene is there', async () => {
    seedSaved({ sceneName: 'Rain' })
    net.apiGet.mockImplementation(async (url: string) =>
      url.startsWith('/api/scenes') ? { scenes: [{ name: 'Rain' }] } : { sessions: [] },
    )
    mount(props())
    await screen.findByText('Restored after the app was closed.')
    expect(screen.getAllByText('Restored after the app was closed.')).toHaveLength(1)
    expect(screen.queryByText(/no longer available/)).toBeNull()
    expect(posted()?.restored).toBe(true)
  })

  it('adds the fallback line when the scene is gone', async () => {
    seedSaved({ sceneName: 'Deleted scene' })
    mount(props())
    await screen.findByText('Restored after the app was closed.')
    expect(
      screen.getByText('That scene is no longer available. The default scene is playing.'),
    ).toBeTruthy()
  })
})

describe('auto-pause off (F10)', () => {
  it('posts interruptionsUntracked and says so once', async () => {
    seedSaved({ autoPause: false })
    mount(props())
    await screen.findByText('Interruptions were not tracked for this session.')
    expect(screen.getAllByText('Interruptions were not tracked for this session.')).toHaveLength(1)
    expect(posted()?.interruptionsUntracked).toBe(true)
  })

  it('posts nothing about it when auto-pause is on', async () => {
    seedSaved()
    mount(props())
    await screen.findByText('Restored after the app was closed.')
    expect(posted()?.interruptionsUntracked).toBeUndefined()
    expect(screen.queryByText(/were not tracked/)).toBeNull()
  })
})

describe('the day count (F3 rule 6)', () => {
  /** Continues a restored session, which counts one interruption, then ends it. */
  const endContinued = async (dayTotal: number) => {
    vi.setSystemTime(T0 + 12 * 60_000 + 5 * 60_000)
    seedSaved()
    const today = dayKey(new Date(), new Date().getTimezoneOffset())
    net.apiGet.mockImplementation(async (url: string) => {
      if (url.startsWith('/api/scenes')) return { scenes: [] }
      if (url.includes(`from=${today}`))
        return { sessions: [{ interruptions: { count: dayTotal }, focusedSeconds: 60 }] }
      return { sessions: [] }
    })
    const p = props()
    const view = mount(p)
    const proceed = await screen.findByRole('button', { name: /continue/i })
    await act(async () => {
      fireEvent.click(proceed)
    })
    await act(async () => {
      vi.setSystemTime(Date.now() + 2 * 60_000)
      view.again({ ...p, legacyRunning: false })
    })
    return screen.findByText('This session was interrupted.')
  }

  it('shows the neutral note when this session takes the day to three', async () => {
    await endContinued(3)
    expect(screen.getAllByText(/interrupted a few times today/)).toHaveLength(1)
  })

  it('shows nothing under three', async () => {
    await endContinued(2)
    expect(screen.queryByText(/interrupted a few times today/)).toBeNull()
  })

  it('shows nothing once the day was already past three before this session', async () => {
    await endContinued(6)
    expect(screen.queryByText(/interrupted a few times today/)).toBeNull()
  })
})
