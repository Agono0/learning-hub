/**
 * Moving a running session to another device (F22, AMB-2902), driven from the component.
 *
 * Two halves, because one without the other is a session destroyed: the tab that gives the session
 * away says it moved and writes no record, and the tab that takes it continues at the position the
 * other one left off. The frame is the core module's - the position, the subject, the break rhythm -
 * and nothing else crosses.
 *
 * The component is the real one. Only the transport, the audio graph and the page's callbacks are
 * stood in for.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { FocusSession, defaultSessionDraft } from '@learning-hub/core/focus/session'
import { MOVE_NOTICE_KEY } from '@learning-hub/core/focus/resume/device-move'
import { en as mergedEn } from '@learning-hub/core/i18n/catalogs/en'
import { en as focPhoneEn } from '@learning-hub/core/i18n/catalogs/lanes/foc-phone'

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

// The words a person reads, not a dotted key: the merged catalog plus the lane this screen's keys
// live in, so a missing key fails as the key itself rather than passing on a fallback.
vi.mock('@/lib/use-app-translator', async () => {
  const merged = await import('@learning-hub/core/i18n/catalogs/en')
  const end = await import('@learning-hub/core/i18n/catalogs/lanes/foc-end')
  const wiring = await import('@learning-hub/core/i18n/catalogs/lanes/c4c-focus-wiring')
  const phone = await import('@learning-hub/core/i18n/catalogs/lanes/foc-phone')
  const table: Record<string, string> = {
    ...(merged.en as Record<string, string>),
    ...wiring.en,
    ...end.en,
    ...phone.en,
  }
  const { formatMessage, hasMessageBlock } = await import('@learning-hub/core/i18n/plural')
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

/** The move the other device published, as `GET /api/focus/moves` answers it. */
const MOVE = {
  id: 'mv-1',
  elapsedSeconds: 600,
  subject: 'Read',
  breakIntervalMin: 45,
  breakLengthMin: 5,
  plannedMinutes: 40,
  publishedAtMs: T0,
}

/** A session saved a minute ago, still inside the window, as the 15 s writer would leave it. */
const seedRunning = () => {
  let clock = T0
  const draft = { ...defaultSessionDraft(), plannedMinutes: 25 }
  const machine = new FocusSession(draft, () => clock)
  machine.start()
  clock = Date.now() - 60_000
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
  legacyRunning: false,
  onRequestLegacyStart: vi.fn(),
  onRequestLegacyEnd: vi.fn(),
  onExtendLegacyTimer: vi.fn(),
  onResumeMoved: vi.fn(),
  ...overrides,
})

const mount = (p: LifecycleProps) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const ui = (next: LifecycleProps) => (
    <QueryClientProvider client={client}>
      <FocusLifecycle {...next} />
    </QueryClientProvider>
  )
  return render(ui(p))
}

/** What was posted to a path, as the lifecycle sent it. */
const posted = (path: string) =>
  net.apiSend.mock.calls.find((c) => c[0] === path && c[1] === 'POST')?.[2] as
    Record<string, unknown> | undefined

beforeEach(() => {
  window.localStorage.clear()
  net.apiGet.mockImplementation(async (url: string) =>
    url === '/api/focus/moves' ? { move: null } : { sessions: [], notes: [], scenes: [] },
  )
  net.apiSend.mockResolvedValue({ ok: true })
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(T0 + 13 * HOUR)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('the tab that takes the session (F22)', () => {
  it('offers a waiting move and claims it only when asked, then continues at the moved position', async () => {
    net.apiGet.mockImplementation(async (url: string) =>
      url === '/api/focus/moves' ? { move: MOVE } : { sessions: [], notes: [], scenes: [] },
    )
    net.apiSend.mockResolvedValue({ ok: true, move: MOVE })
    const p = props()
    mount(p)
    const title = await screen.findByText(focPhoneEn['focPhone.move.waitingTitle'])
    expect(title).toBeTruthy()
    // Reading the offer is not taking it: a claim is permanent, so it waits for the press.
    expect(posted('/api/focus/moves/mv-1/claim')).toBeUndefined()
    const press = screen.getByRole('button', { name: focPhoneEn['focPhone.move.resume'] })
    await act(async () => {
      fireEvent.click(press)
    })
    await waitFor(() => expect(p.onResumeMoved).toHaveBeenCalledTimes(1))
    // The claim carries no body: the move is the path and the person is the principal, so there is
    // nothing to send and nothing for a caller to get wrong.
    expect(net.apiSend).toHaveBeenCalledWith('/api/focus/moves/mv-1/claim', 'POST')
    // The length travels with the session: this device's draft says 25 and the session says 40, and
    // the session wins, because a block that changes length when it changes device is not the same
    // block.
    expect(p.onResumeMoved).toHaveBeenCalledWith(
      expect.objectContaining({ minutes: 40, task: 'Read', startedAtMs: Date.now() - 600_000 }),
    )
  })

  it('offers a move that arrives after the tab was opened, when the person comes back to it', async () => {
    // The other device publishes while this one sits open in the draft state: the read on arrival
    // happened before the move existed, so the offer has to come from the re-read on returning.
    let waiting: typeof MOVE | null = null
    net.apiGet.mockImplementation(async (url: string) =>
      url === '/api/focus/moves' ? { move: waiting } : { sessions: [], notes: [], scenes: [] },
    )
    mount(props())
    await waitFor(() => expect(net.apiGet).toHaveBeenCalledWith('/api/focus/moves'))
    expect(screen.queryByText(focPhoneEn['focPhone.move.waitingTitle'])).toBeNull()
    waiting = MOVE
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(await screen.findByText(focPhoneEn['focPhone.move.waitingTitle'])).toBeTruthy()
  })

  it('says once that this device keeps its own breaks, when the move carries a different rhythm', async () => {
    // Rule 4: the receiving device's break settings win for the rest of the session, stated once. The
    // move says 30/10 and this device's draft says 45/5, so the sentence is due - and it has to be on
    // screen while the session runs, not in a state the person is no longer in.
    // Half a minute in, so ending the session afterwards is the one action a discard is.
    const moved = { ...MOVE, elapsedSeconds: 30, breakIntervalMin: 30, breakLengthMin: 10 }
    net.apiGet.mockImplementation(async (url: string) =>
      url === '/api/focus/moves' ? { move: moved } : { sessions: [], notes: [], scenes: [] },
    )
    net.apiSend.mockImplementation(async (url: string) => {
      if (url.endsWith('/claim')) return { ok: true, move: moved }
      throw Object.assign(new Error('pending'), { code: 'move_pending' })
    })
    const p = props()
    mount(p)
    const press = await screen.findByRole('button', { name: focPhoneEn['focPhone.move.resume'] })
    await act(async () => {
      fireEvent.click(press)
    })
    await waitFor(() => expect(p.onResumeMoved).toHaveBeenCalled())
    expect(screen.getAllByText(focPhoneEn['focPhone.move.breaks'])).toHaveLength(1)
    // A refused second move re-renders the bar; the sentence is still said once, not once per render.
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: focPhoneEn['focPhone.move.continue'] }))
    })
    await waitFor(() => expect(screen.getByText(focPhoneEn['focPhone.move.pending'])).toBeTruthy())
    expect(screen.getAllByText(focPhoneEn['focPhone.move.breaks'])).toHaveLength(1)
    // The sentence is about the session that is running. Once it is over the person is back in a
    // draft, and it must not be there: said once means once, not once per state.
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: mergedEn['focus.session.discard'] }))
    })
    expect(screen.queryByText(focPhoneEn['focPhone.move.breaks'])).toBeNull()
  })

  it('says the session is gone when the claim loses the race', async () => {
    net.apiGet.mockImplementation(async (url: string) =>
      url === '/api/focus/moves' ? { move: MOVE } : { sessions: [], notes: [], scenes: [] },
    )
    net.apiSend.mockRejectedValue(Object.assign(new Error('taken'), { code: 'taken' }))
    const p = props()
    mount(p)
    const press = await screen.findByRole('button', { name: focPhoneEn['focPhone.move.resume'] })
    await act(async () => {
      fireEvent.click(press)
    })
    await waitFor(() => expect(screen.getByText(focPhoneEn['focPhone.move.gone'])).toBeTruthy())
    expect(p.onResumeMoved).not.toHaveBeenCalled()
  })
})

describe('the tab that gives the session away (F22)', () => {
  it('posts the frame, records the move, stops, and writes no record of its own', async () => {
    seedRunning()
    const p = props({ legacyRunning: true })
    mount(p)
    // The saved session is still inside the window, so this tab resumes it and the bar appears.
    const keep = await screen.findByRole('button', { name: mergedEn['focus.restore.continue'] })
    await act(async () => {
      fireEvent.click(keep)
    })
    const away = await screen.findByRole('button', { name: focPhoneEn['focPhone.move.continue'] })
    await act(async () => {
      fireEvent.click(away)
    })
    await waitFor(() => expect(posted('/api/focus/moves')).toBeDefined())
    // The frame is the core module's four fields and nothing else.
    expect(Object.keys(posted('/api/focus/moves') ?? {}).sort()).toEqual([
      'breakIntervalMin',
      'breakLengthMin',
      'elapsedSeconds',
      'plannedMinutes',
      'subject',
    ])
    // Rule 5, said once: the tab that lost the session paints the sentence itself, so the flag the
    // notice reads is cleared here rather than left to be said again on the next visit. This case
    // used to expect '1', which encoded the double sentence as correct.
    expect(window.localStorage.getItem(MOVE_NOTICE_KEY)).toBeNull()
    // And it stops: the session is on the other device, so no record is written here.
    await waitFor(() => expect(p.onRequestLegacyEnd).toHaveBeenCalled())
    expect(posted('/api/sessions')).toBeUndefined()
    expect(await screen.findByText(focPhoneEn['focPhone.moved.line'])).toBeTruthy()
  })

  it('says a move is already waiting instead of stopping the session', async () => {
    seedRunning()
    net.apiSend.mockRejectedValue(
      Object.assign(new Error('pending'), { code: 'move_pending' }),
    )
    const p = props({ legacyRunning: true })
    mount(p)
    const keep = await screen.findByRole('button', { name: mergedEn['focus.restore.continue'] })
    await act(async () => {
      fireEvent.click(keep)
    })
    const away = await screen.findByRole('button', { name: focPhoneEn['focPhone.move.continue'] })
    await act(async () => {
      fireEvent.click(away)
    })
    await waitFor(() =>
      expect(screen.getByText(focPhoneEn['focPhone.move.pending'])).toBeTruthy(),
    )
    // A pending move is not a failure: the session keeps running on this device.
    expect(window.localStorage.getItem(MOVE_NOTICE_KEY)).toBeNull()
    expect(p.onRequestLegacyEnd).not.toHaveBeenCalled()
  })
})
