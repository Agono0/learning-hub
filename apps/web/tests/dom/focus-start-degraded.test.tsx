/**
 * The start path of the focus screen, driven: one control starts a session, the length the person
 * typed in the summary is the length the timer runs, a discard that a strict lock refuses says why,
 * a discard that leaves a room says only that, and a start on a device that is not ready says what
 * is wrong and still runs (F1, F2, F5, F11 / AMB-2700, AMB-2704, AMB-2706).
 *
 * The component is the real one. Only the page's own edges are stood in for: the two transport
 * calls, the shared audio graph (a browser has one; happy-dom does not), and the callbacks `/focus`
 * passes in.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const graph = vi.hoisted(() => ({ getSharedAudioContext: vi.fn() }))
const net = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

// A browser has an audio graph; the test document does not. `getMasterGain` is here because
// session-cues imports it by name, not because anything in this file calls it.
vi.mock('@/lib/audio-graph', () => ({
  getSharedAudioContext: graph.getSharedAudioContext,
  getMasterGain: vi.fn(async () => ({})),
}))

vi.mock('@/lib/transport', () => ({ apiGet: net.apiGet, apiSend: net.apiSend }))

// The lane's own keys are not in the merged catalog until the orchestra registers the lane, so the
// translator reads the merged catalog and this lane together: the test asserts the words a person
// reads, not a dotted key.
vi.mock('@/lib/use-app-translator', async () => {
  const merged = await import('@learning-hub/core/i18n/catalogs/en')
  const lane = await import('@learning-hub/core/i18n/catalogs/lanes/foc-start')
  const table: Record<string, string> = { ...(merged.en as Record<string, string>), ...lane.en }
  const fill = (template: string, vars?: Record<string, unknown>) =>
    template.replace(/\{(\w+)\}/g, (_, key) => String(vars?.[key] ?? ''))
  return {
    useAppTranslator: () => ({
      t: (key: string, vars?: Record<string, unknown>) => fill(table[key] ?? key, vars),
      dir: 'ltr',
    }),
  }
})

const { FocusLifecycle } = await import('../../src/components/focus/FocusLifecycle')
const { startProblems } = await import('../../src/lib/focus-start-problems')

type LifecycleProps = React.ComponentProps<typeof FocusLifecycle>

const draftOf = (overrides: Partial<LifecycleProps> = {}): LifecycleProps => ({
  minutes: 25,
  task: '',
  locale: 'en',
  legacyRunning: false,
  // F1: the page's block card presses this handle, and the lifecycle publishes its own begin into
  // it. A fresh object per mount, the way the page's ref is one object per page.
  startHandle: { current: null },
  onRequestLegacyStart: vi.fn(),
  onRequestLegacyEnd: vi.fn(),
  onExtendLegacyTimer: vi.fn(),
  ...overrides,
})

/** The props of the last mount, so `start` can press the handle the lifecycle publishes (F1). */
let mounted: LifecycleProps | null = null

const mount = (overrides: Partial<LifecycleProps> = {}) => {
  const props = draftOf(overrides)
  mounted = props
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const utils = render(
    <QueryClientProvider client={client}>
      <FocusLifecycle {...props} />
    </QueryClientProvider>,
  )
  return { ...utils, props }
}

/** Starts a session the way the page's one start control does, and waits for the running screen. */
const start = async () => {
  await act(async () => {
    mounted?.startHandle?.current?.begin()
  })
  await waitFor(() => expect(screen.getByRole('button', { name: 'Discard session' })).toBeTruthy())
}

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('en'))
  net.apiGet.mockResolvedValue({ sessions: [], notes: [] })
  net.apiSend.mockResolvedValue({})
  graph.getSharedAudioContext.mockResolvedValue({ state: 'running' })
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('the problems a start reports', () => {
  it('reads each state the device can be in', () => {
    expect(
      startProblems({ online: true, planLoading: false, audio: 'running', deviceSilent: false }),
    ).toEqual([])
    expect(
      startProblems({ online: false, planLoading: false, audio: 'running', deviceSilent: false }),
    ).toEqual(['offline'])
    expect(
      startProblems({ online: true, planLoading: false, audio: 'suspended', deviceSilent: false }),
    ).toEqual(['audio-blocked'])
    expect(
      startProblems({ online: true, planLoading: false, audio: 'running', deviceSilent: true }),
    ).toEqual(['audio-blocked'])
    expect(
      startProblems({ online: true, planLoading: false, audio: 'failed', deviceSilent: false }),
    ).toEqual(['audio-failed'])
    expect(
      startProblems({ online: true, planLoading: true, audio: 'running', deviceSilent: false }),
    ).toEqual(['planner-loading'])
  })
})

describe('one control starts a session (F1)', () => {
  it('renders no start button of its own and publishes the one the page presses', async () => {
    const { props } = mount()
    // The block card's button is the page's one start control; the summary starts nothing, so a
    // second press cannot exist inside this panel.
    expect(screen.queryByRole('button', { name: 'Start session' })).toBeNull()
    expect(props.startHandle?.current?.begin).toBeTypeOf('function')
  })

  it('starts the session the summary describes', async () => {
    const { props } = mount()
    await start()
    expect(props.onRequestLegacyStart).toHaveBeenCalledTimes(1)
  })
})

describe('the summary is the length the timer runs (F2)', () => {
  it('carries a length typed only in the summary into the start', async () => {
    const { props } = mount()
    await act(async () => {
      fireEvent.change(screen.getByLabelText('Length'), { target: { value: '50' } })
    })
    await start()
    expect(props.onRequestLegacyStart).toHaveBeenCalledWith(
      expect.objectContaining({ plannedMinutes: 50 }),
    )
  })

  it('still lets the page prefill the draft, and does not write back over an edit', async () => {
    const { props, rerender } = mount()
    await act(async () => {
      fireEvent.change(screen.getByLabelText('Length'), { target: { value: '50' } })
    })
    // The page's own inputs change (a task is typed): the summary's length survives it.
    await act(async () => {
      rerender(
        <QueryClientProvider client={new QueryClient()}>
          <FocusLifecycle {...props} task="Read chapter 3" />
        </QueryClientProvider>,
      )
    })
    await start()
    expect(props.onRequestLegacyStart).toHaveBeenCalledWith(
      expect.objectContaining({ plannedMinutes: 50, taskLabel: 'Read chapter 3' }),
    )
  })
})

describe('a start that is not clean still runs, and says why (F11)', () => {
  it('says the session is kept on this device when the start is offline', async () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true })
    const { props } = mount()
    await start()
    expect(props.onRequestLegacyStart).toHaveBeenCalledTimes(1)
    expect(screen.getByText(/You are offline\. This session is kept on this device/)).toBeTruthy()
    // Rule 5: a retry is offered where one makes sense. Being offline is not one of those places.
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
  })

  it('says sound is blocked when the browser is waiting for a tap, and still starts', async () => {
    graph.getSharedAudioContext.mockResolvedValue({ state: 'suspended' })
    const { props } = mount()
    await start()
    expect(props.onRequestLegacyStart).toHaveBeenCalledTimes(1)
    expect(screen.getByText(/Sound is blocked here/)).toBeTruthy()
  })

  it('says sound could not start when the graph cannot be built', async () => {
    graph.getSharedAudioContext.mockRejectedValue(new Error('no output device'))
    mount()
    await start()
    expect(screen.getByText(/Sound could not start/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
  })

  it('says nothing at all when the device is ready', async () => {
    mount()
    await start()
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
    expect(screen.queryByText(/You are offline/)).toBeNull()
  })
})

describe('a discard that a strict lock refuses says why (F5)', () => {
  it('refuses with a stated reason and keeps the session running', async () => {
    const { props } = mount({ lockRunning: true, lockStrict: true })
    await start()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Discard session' }))
    })
    expect(screen.getByRole('alert').textContent).toMatch(/A strict focus lock is running/)
    expect(props.onRequestLegacyEnd).not.toHaveBeenCalled()
    // The session is still running: the discard control is still there.
    expect(screen.getByRole('button', { name: 'Discard session' })).toBeTruthy()
  })

  it('discards as before when the lock is not strict', async () => {
    const { props } = mount({ lockRunning: true, lockStrict: false })
    await start()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Discard session' }))
    })
    expect(props.onRequestLegacyEnd).toHaveBeenCalled()
  })
})

describe('a discard in a room says only that the person left (F5)', () => {
  it('leaves the room and says so, without describing the session', async () => {
    const onLeaveRoom = vi.fn()
    mount({ inRoom: true, onLeaveRoom })
    await start()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Discard session' }))
    })
    expect(onLeaveRoom).toHaveBeenCalledTimes(1)
    expect(screen.getByText('You left the room.')).toBeTruthy()
  })

  it('leaves no room behind when there was none', async () => {
    const onLeaveRoom = vi.fn()
    mount({ inRoom: false, onLeaveRoom })
    await start()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Discard session' }))
    })
    expect(onLeaveRoom).not.toHaveBeenCalled()
    expect(screen.queryByText('You left the room.')).toBeNull()
  })
})
