/**
 * PWS-003 through the DOM: a waiting worker is announced politely, and the page
 * reloads only when the reader asks and nothing is in flight.
 *
 * The worker is faked (the real one needs a browser and a server); everything
 * above it is real: the core decision, the catalog copy, the component.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { UpdateReadyBanner } from '../../src/ui/UpdateReadyBanner'
import type { SwRegistrationLike, SwWorkerLike } from '../../src/lib/sw-update-client'

afterEach(() => {
  cleanup()
})

interface FakeWorker extends SwWorkerLike {
  state: string
  postMessage(message: unknown): void
}

function worker(): FakeWorker {
  return { state: 'installed', postMessage: vi.fn((_message: unknown) => undefined) }
}

interface FakeRegistration extends SwRegistrationLike {
  waiting: FakeWorker | null
  fire(type: string): void
}

function registration(waiting: FakeWorker | null = worker()): FakeRegistration {
  const listeners = new Map<string, Set<() => void>>()
  return {
    waiting,
    active: worker(),
    installing: null,
    addEventListener(type: string, listener: () => void) {
      if (!listeners.has(type)) listeners.set(type, new Set())
      listeners.get(type)!.add(listener)
    },
    removeEventListener(type: string, listener: () => void) {
      listeners.get(type)?.delete(listener)
    },
    fire(type: string) {
      for (const listener of listeners.get(type) ?? []) listener()
    },
  }
}

function source(reg: FakeRegistration | undefined) {
  const listeners = new Map<string, Set<() => void>>()
  return {
    getRegistration: async () => reg,
    addEventListener(type: string, listener: () => void) {
      if (!listeners.has(type)) listeners.set(type, new Set())
      listeners.get(type)!.add(listener)
    },
    removeEventListener(type: string, listener: () => void) {
      listeners.get(type)?.delete(listener)
    },
    fire(type: string) {
      for (const listener of listeners.get(type) ?? []) listener()
    },
  }
}

describe('update-ready banner (PWS-003)', () => {
  it('announces a waiting worker and reloads only after the reader asks', async () => {
    const reg = registration()
    const sw = source(reg)
    const reload = vi.fn()
    render(<UpdateReadyBanner serviceWorker={sw} reload={reload} />)

    const banner = await screen.findByRole('status')
    expect(banner.textContent).toContain('A new version of Learning HUB is ready')
    // The announcement is polite and says it never applies itself.
    expect(banner.textContent).toContain('never on its own')
    expect(reload).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Reload' }))
    expect(reg.waiting!.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
    // The page waits for the new worker to control it, so the reader is not
    // handed the old bundle again.
    expect(reload).not.toHaveBeenCalled()

    act(() => sw.fire('controllerchange'))
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('does not reload over an unsaved draft, and says so', async () => {
    const reg = registration()
    const sw = source(reg)
    const reload = vi.fn()
    render(
      <UpdateReadyBanner
        serviceWorker={sw}
        reload={reload}
        session={{ dirtyDraft: true, readingSessionOpen: false }}
      />,
    )

    const banner = await screen.findByRole('status')
    // The notice is never suppressed by work in flight.
    expect(banner.textContent).toContain('A new version of Learning HUB is ready')

    fireEvent.click(screen.getByRole('button', { name: 'Reload' }))
    expect(reg.waiting!.postMessage).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
    expect(screen.getByText(/finish what you are working on/)).toBeTruthy()
  })

  it('ignores a controller change nobody asked for', async () => {
    const reg = registration()
    const sw = source(reg)
    const reload = vi.fn()
    render(<UpdateReadyBanner serviceWorker={sw} reload={reload} />)
    await screen.findByRole('status')

    act(() => sw.fire('controllerchange'))
    expect(reload).not.toHaveBeenCalled()
  })

  it('renders nothing when no worker is waiting', async () => {
    const sw = source(registration(null))
    render(<UpdateReadyBanner serviceWorker={sw} reload={vi.fn()} />)
    await act(async () => {})
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('renders nothing when the browser has no service worker at all', async () => {
    render(<UpdateReadyBanner serviceWorker={null} reload={vi.fn()} />)
    await act(async () => {})
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('lets the reader put the banner away without applying anything', async () => {
    const reg = registration()
    const sw = source(reg)
    const reload = vi.fn()
    render(<UpdateReadyBanner serviceWorker={sw} reload={reload} />)
    await screen.findByRole('status')

    fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
    expect(screen.queryByRole('status')).toBeNull()
    expect(reg.waiting!.postMessage).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
  })
})
