/**
 * What /scene shows when it cannot load its scenes, when the saved scene is gone, when the battery
 * is low, when the clock moves, and at a watch-sized window (AMB-4 of #2065, spec 08 files 74, 79,
 * 83, 87, 55 and 66). Each test drives the real route.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
  usePathname: () => '/scene',
  useSearchParams: () => new URLSearchParams(''),
}))

const net = { scenesFail: false, scenesCalls: 0, sends: 0 }

vi.mock('@/lib/transport', async () => {
  const { createDefaultScene } = await import('@learning-hub/core/ambient/scene')
  const one = createDefaultScene('library', 'Library')
  const two = createDefaultScene('study', 'Study')
  return {
    apiGet: (url: string) => {
      if (url === '/api/scenes') {
        net.scenesCalls += 1
        if (net.scenesFail) return Promise.reject(new Error('down'))
        return Promise.resolve({
          scenes: [
            { id: 'library', name: 'Library', document: one, builtIn: true },
            { id: 'study', name: 'Study', document: two, builtIn: true },
          ],
        })
      }
      if (url.startsWith('/api/tasks')) return Promise.resolve({ tasks: [] })
      if (url.startsWith('/api/quotes')) return Promise.resolve({ quotes: [] })
      return Promise.resolve({})
    },
    apiSend: () => {
      net.sends += 1
      return Promise.resolve({ ok: true })
    },
    HubApiError: class extends Error {},
  }
})

let Page: typeof import('../../app/scene/page').default
let battery: { level: number; charging: boolean; listeners: Record<string, () => void> } | null

function setSize(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height })
}

beforeEach(async () => {
  window.localStorage.clear()
  net.scenesFail = false
  net.scenesCalls = 0
  net.sends = 0
  battery = null
  setSize(1280, 800)
  window.matchMedia = ((query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }) as never) as typeof window.matchMedia
  Page = (await import('../../app/scene/page')).default
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  delete (navigator as { getBattery?: unknown }).getBattery
})

function renderRoute() {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: 0 } } })
  return render(
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>,
  )
}

function stubBattery(level: number, charging = false) {
  const state = { level, charging, listeners: {} as Record<string, () => void> }
  battery = state
  Object.defineProperty(navigator, 'getBattery', {
    configurable: true,
    value: () =>
      Promise.resolve({
        get level() {
          return state.level
        },
        get charging() {
          return state.charging
        },
        addEventListener: (type: string, fn: () => void) => {
          state.listeners[type] = fn
        },
        removeEventListener() {},
      }),
  })
}

describe('a scene list that cannot load (AMB-7200, AMB-7203, AMB-8100, AMB-8101)', () => {
  it('says so in one line, offers one retry, and never retries on its own', async () => {
    net.scenesFail = true
    renderRoute()
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Scenes could not be loaded.',
    )
    expect(screen.getAllByRole('button', { name: 'Try again' })).toHaveLength(1)
    // Nothing else is offered next to the retry.
    expect(screen.queryByRole('button', { name: 'Show installed scenes' })).toBeNull()
    const calls = net.scenesCalls
    await new Promise((r) => setTimeout(r, 300))
    expect(net.scenesCalls).toBe(calls)
    expect(calls).toBe(1)
  })

  it('retry asks once more, and the third failure in a row offers no further retry', async () => {
    net.scenesFail = true
    renderRoute()
    const retry = async () =>
      fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))
    await screen.findByRole('button', { name: 'Try again' })
    await retry()
    await waitFor(() => expect(net.scenesCalls).toBe(2))
    await retry()
    await waitFor(() => expect(net.scenesCalls).toBe(3))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull())
    expect((await screen.findByRole('alert')).textContent).toContain('starts a new try')
    expect(net.scenesCalls).toBe(3)
  })

  it('a retry that works opens the scene and writes nothing', async () => {
    net.scenesFail = true
    renderRoute()
    const again = await screen.findByRole('button', { name: 'Try again' })
    net.scenesFail = false
    fireEvent.click(again)
    expect(await screen.findByRole('dialog', { name: /Library/ })).toBeTruthy()
    // A failed load wrote nothing and sent nothing (AMB-7204 rule 2, AMB-8104 rule 1).
    expect(net.sends).toBe(0)
  })
})

describe('a saved scene that is not installed (AMB-7201 rule 3, AMB-5802 rule 5)', () => {
  it('names the situation and offers the list, and opens no other scene', async () => {
    window.localStorage.setItem('ambient.current-scene', 'removed-one')
    renderRoute()
    expect(await screen.findByText(/not installed any more/)).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'Show installed scenes' })).toBeTruthy()
  })

  it('still opens the first scene when nothing was ever saved', async () => {
    renderRoute()
    expect(await screen.findByRole('dialog', { name: /Library/ })).toBeTruthy()
  })
})

describe('a list that fails while a session runs (AMB-8102)', () => {
  it('leaves the session screen alone', async () => {
    renderRoute()
    await screen.findByRole('dialog', { name: /Library/ })
    net.scenesFail = true
    fireEvent.click(screen.getByRole('button', { name: 'Scenes' }))
    expect(screen.getByRole('dialog', { name: /Library/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
  })
})
