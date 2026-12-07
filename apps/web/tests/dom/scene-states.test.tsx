/**
 * What /scene shows when it cannot load its scenes, when the saved scene is gone, when the battery
 * is low, when the clock moves, and at a watch-sized window (AMB-4 of #2065, spec 08 files 74, 79,
 * 83, 87, 55 and 66). Each test drives the real route.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { idleTimerState, serializeTimerState, startFocus } from '@learning-hub/core/focus-timer'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { en as en_p1_designer_panels } from '@learning-hub/core/i18n/catalogs/lanes/p1-designer-panels'
import { LEGACY_EN as en_legacy } from '@learning-hub/core/i18n/catalogs/legacy-en'
import { en as en_l3_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as en_t7_ambient_resurface } from '@learning-hub/core/i18n/catalogs/lanes/t7-ambient-resurface'
import { en as en_l6v_ambient_prefs } from '@learning-hub/core/i18n/catalogs/lanes/l6v-ambient-prefs'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
  usePathname: () => '/scene',
  useSearchParams: () => new URLSearchParams(''),
}))

const net = { scenesFail: false, scenesCalls: 0, sends: 0 }

/** The capped state's one action is `window.location.reload()` (#2775). Seen, not performed. */
const reload = vi.fn()

vi.mock('@/lib/transport', async () => {
  const { createDefaultScene } = await import('@learning-hub/core/ambient/scene')
  const one = createDefaultScene('library', en_p1_designer_panels['designerPanels.option.library'])
  const two = createDefaultScene('study', en_legacy['settings.section.study'])
  return {
    apiGet: (url: string) => {
      if (url === '/api/scenes') {
        net.scenesCalls += 1
        if (net.scenesFail) return Promise.reject(new Error('down'))
        return Promise.resolve({
          scenes: [
            {
              id: 'library',
              name: en_p1_designer_panels['designerPanels.option.library'],
              document: one,
              builtIn: true,
            },
            {
              id: 'study',
              name: en_legacy['settings.section.study'],
              document: two,
              builtIn: true,
            },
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
// Imported after the mocks are registered: the provider's module graph reaches the mocked
// transport, and a static import of it lands before the mock factories can run.
let GlobalTimerProvider: typeof import('../../src/lib/use-global-timer').GlobalTimerProvider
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
  reload.mockClear()
  // The page reloads from the capped failure state, and a test that really reloaded would leave the
  // document it is asserting about. Patch the one property: replacing `window.location` wholesale
  // breaks happy-dom's Location private fields ("Cannot read private member #url") and takes every
  // case in the file with it, not just the one that needed the stub.
  Object.defineProperty(window.location, 'reload', {
    configurable: true,
    writable: true,
    value: reload,
  })
  setSize(1280, 800)
  window.matchMedia = ((query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }) as never) as typeof window.matchMedia
  Page = (await import('../../app/scene/page')).default
  GlobalTimerProvider = (await import('../../src/lib/use-global-timer')).GlobalTimerProvider
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  delete (navigator as { getBattery?: unknown }).getBattery
})

/** The scene screen shows the app's one focus session, so a test that needs a running block seeds it. */
function seedRunningTimer(minutes = 25, startedAt = new Date()) {
  const state = { ...startFocus(idleTimerState(), { plannedMinutes: minutes }, startedAt) }
  window.localStorage.setItem('lh-focus-timer-state', JSON.stringify(serializeTimerState(state)))
}

function renderRoute() {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: 0 } } })
  return render(
    <QueryClientProvider client={client}>
      <GlobalTimerProvider>
        <Page />
      </GlobalTimerProvider>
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
      en_l3_designer_settings['ambient.scenes.error'],
    )
    expect(
      screen.getAllByRole('button', { name: en_t7_ambient_resurface['t7.room.retryNow'] }),
    ).toHaveLength(1)
    // Nothing else is offered next to the retry.
    expect(
      screen.queryByRole('button', { name: en_l6v_ambient_prefs['ambient.prefs.sceneOpenList'] }),
    ).toBeNull()
    const calls = net.scenesCalls
    await new Promise((r) => setTimeout(r, 300))
    expect(net.scenesCalls).toBe(calls)
    expect(calls).toBe(1)
  })

  it('retry asks once more, and the third failure in a row offers no further retry', async () => {
    net.scenesFail = true
    renderRoute()
    const retry = async () =>
      fireEvent.click(
        await screen.findByRole('button', { name: en_t7_ambient_resurface['t7.room.retryNow'] }),
      )
    await screen.findByRole('button', { name: en_t7_ambient_resurface['t7.room.retryNow'] })
    await retry()
    await waitFor(() => expect(net.scenesCalls).toBe(2))
    await retry()
    await waitFor(() => expect(net.scenesCalls).toBe(3))
    // The cap holds: no third refetch. What is left under the same word is the reload the reader
    // would have performed by hand (#2775), so the assertion is about what the button does, not
    // about nothing being there - a sentence with nothing to click was the bug that changed.
    expect((await screen.findByRole('alert')).textContent).toContain('starts a new try')
    const capped = screen.getByRole('button', {
      name: en_t7_ambient_resurface['t7.room.retryNow'],
    })
    fireEvent.click(capped)
    expect(reload).toHaveBeenCalledTimes(1)
    expect(net.scenesCalls).toBe(3)
  })

  it('a retry that works opens the scene and writes nothing', async () => {
    net.scenesFail = true
    renderRoute()
    const again = await screen.findByRole('button', {
      name: en_t7_ambient_resurface['t7.room.retryNow'],
    })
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
    expect(
      screen.getByRole('button', { name: en_l6v_ambient_prefs['ambient.prefs.sceneOpenList'] }),
    ).toBeTruthy()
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
    fireEvent.click(
      screen.getByRole('button', { name: en_l3_designer_settings['ambient.scenes.label'] }),
    )
    expect(screen.getByRole('dialog', { name: /Library/ })).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: en_t7_ambient_resurface['t7.room.retryNow'] }),
    ).toBeNull()
  })
})

describe('the low battery line (AMB-7700, AMB-7702, AMB-7703, AMB-7704)', () => {
  it('appears once at 15 percent, in words, with no percentage and no advice', async () => {
    stubBattery(0.3)
    renderRoute()
    await screen.findByRole('dialog', { name: /Library/ })
    expect(document.querySelector('[data-low-battery]')).toBeNull()
    await act(async () => {
      battery!.level = 0.15
      battery!.listeners.levelchange?.()
    })
    const line = await waitFor(() => {
      const el = document.querySelector('[data-low-battery]')
      expect(el).not.toBeNull()
      return el as HTMLElement
    })
    expect(line.textContent).toBe(en_l6v_ambient_prefs['ambient.state.lowBattery'])
    expect(line.textContent).not.toMatch(/\d|charge|save power/i)
    // The session keeps running and nothing was written or refused.
    expect(screen.getByRole('dialog', { name: /Library/ })).toBeTruthy()
    expect(net.sends).toBe(0)
  })

  it('does not repeat at a lower level and is not withdrawn by a charge', async () => {
    stubBattery(0.12)
    renderRoute()
    await waitFor(() => expect(document.querySelectorAll('[data-low-battery]')).toHaveLength(1))
    await act(async () => {
      battery!.level = 0.05
      battery!.listeners.levelchange?.()
    })
    expect(document.querySelectorAll('[data-low-battery]')).toHaveLength(1)
    await act(async () => {
      battery!.level = 0.9
      battery!.charging = true
      battery!.listeners.chargingchange?.()
    })
    expect(document.querySelectorAll('[data-low-battery]')).toHaveLength(1)
  })

  it('shows nothing when the device is charging', async () => {
    stubBattery(0.1, true)
    renderRoute()
    await screen.findByRole('dialog', { name: /Library/ })
    await new Promise((r) => setTimeout(r, 50))
    expect(document.querySelector('[data-low-battery]')).toBeNull()
  })
})

describe('the timer across a clock change (AMB-5303)', () => {
  it('a hidden tab does not lose time', async () => {
    vi.useFakeTimers({
      toFake: ['setInterval', 'clearInterval', 'performance', 'Date'],
    })
    seedRunningTimer()
    renderRoute()
    await vi.waitFor(() => expect(screen.getByRole('dialog', { name: /Library/ })).toBeTruthy())
    // The session timer, not the scene's clock of the day, which is also `tabular-nums`.
    const timer = () => screen.getByRole('timer').textContent
    expect(timer()).toBe('25:00')
    // A background tab throttles its intervals; the countdown is re-derived from the session, so
    // the next frame after ten real seconds shows ten seconds fewer.
    await act(async () => {
      vi.advanceTimersByTime(10_000)
    })
    expect(timer()).toBe('24:50')
    await act(async () => {
      vi.advanceTimersByTime(10_000)
    })
    expect(timer()).toBe('24:40')
  })
})

describe('the watch-sized window (AMB-6401, AMB-6403)', () => {
  it('keeps the timer, the pause control and the scene name at 300 wide', async () => {
    setSize(300, 640)
    seedRunningTimer()
    renderRoute()
    await screen.findByRole('dialog', { name: /Library/ })
    await waitFor(() => expect(document.querySelector('[data-layout="essentials"]')).not.toBeNull())
    expect(
      screen.getByRole('button', { name: en_l6v_ambient_prefs['ambient.control.pause'] }),
    ).toBeTruthy()
    expect(screen.getByText(/Library/i)).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: en_l3_designer_settings['ambient.share.open'] }),
    ).toBeNull()
  })

  it('shows minutes only at 200 by 250 and says the seconds are hidden', async () => {
    setSize(200, 250)
    seedRunningTimer()
    renderRoute()
    await screen.findByRole('dialog', { name: /Library/ })
    expect(
      await screen.findByText(en_l6v_ambient_prefs['ambient.screen.secondsHidden']),
    ).toBeTruthy()
    expect(document.querySelector('[data-layout="minutes-only"] p')!.textContent).toBe('25')
    // The session is running at this size and sound is not refused.
    expect(
      screen.getByRole('button', { name: en_l6v_ambient_prefs['ambient.control.pause'] }),
    ).toBeTruthy()
  })
})
