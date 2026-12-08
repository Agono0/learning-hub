/**
 * The scene screen's transport row with no block running.
 *
 * What was wrong: every control in the row looked live and did nothing on a phone. The row was not
 * unwired - pressing a control called the right thing - but the scene face's own surface
 * (`absolute inset-x-0 top-1/3 bottom-0 z-10 pointer-events-auto`) painted over the row and took
 * every tap, so the handlers never ran. `fireEvent.click` in a DOM test dispatches on the element
 * itself and cannot see that, which is why these cases also pin the two rules that make the tap
 * land: the row paints above the scene layers, and the face's surface stops above the row.
 *
 * The behaviour each control must have with no session running is the point of the rest: the play
 * control starts a block, the audio control starts the scene's sounds, mute and fullscreen act on
 * their own (they do not depend on a session), and exit leaves the scene.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { en as en_p1_designer_panels } from '@learning-hub/core/i18n/catalogs/lanes/p1-designer-panels'
import { LEGACY_EN as en_legacy } from '@learning-hub/core/i18n/catalogs/legacy-en'
import { en as en_l3_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as en_l6v_ambient_prefs } from '@learning-hub/core/i18n/catalogs/lanes/l6v-ambient-prefs'

const push = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: () => {}, back: () => {} }),
  usePathname: () => '/scene',
  useSearchParams: () => new URLSearchParams(''),
}))

const net = { sends: [] as string[] }

vi.mock('@/lib/transport', async () => {
  const { createDefaultScene } = await import('@learning-hub/core/ambient/scene')
  const one = createDefaultScene('library', en_p1_designer_panels['designerPanels.option.library'])
  const two = createDefaultScene('study', en_legacy['settings.section.study'])
  return {
    apiGet: (url: string) => {
      if (url === '/api/scenes') {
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
    apiSend: (url: string) => {
      net.sends.push(url)
      if (url === '/api/focus') return Promise.resolve({ session: { id: 1 } })
      return Promise.resolve({ ok: true })
    },
    HubApiError: class extends Error {},
  }
})

let Page: typeof import('../../app/scene/page').default
let GlobalTimerProvider: typeof import('../../src/lib/use-global-timer').GlobalTimerProvider

const startSessionLabel = en_l6v_ambient_prefs['ambient.screen.session.startShort']
const audioPlayLabel = en_legacy['audio.session.play']
const audioPauseLabel = en_legacy['audio.session.pause']
const muteLabel = en_l3_designer_settings['ambient.screen.mute']
const unmuteLabel = en_l3_designer_settings['ambient.screen.unmute']
const fullscreenLabel = en_l3_designer_settings['ambient.screen.fullscreen']
const exitFullscreenLabel = en_l3_designer_settings['ambient.screen.exitFullscreen']
const exitLabel = en_l3_designer_settings['ambient.screen.exit']

function setSize(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height })
}

/** The document's fullscreen surface, stubbed per case: the browser's, not the app's. */
function stubFullscreenApi(options: { supported: boolean }) {
  const request = vi.fn(() => Promise.resolve())
  Object.defineProperty(document, 'fullscreenEnabled', {
    configurable: true,
    value: options.supported,
  })
  Object.defineProperty(document.documentElement, 'requestFullscreen', {
    configurable: true,
    writable: true,
    value: options.supported ? request : undefined,
  })
  return request
}

/** Move the document in or out of fullscreen the way the browser reports it. */
function setBrowserFullscreen(on: boolean) {
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    value: on ? document.documentElement : null,
  })
  document.dispatchEvent(new Event('fullscreenchange'))
}

beforeEach(async () => {
  window.localStorage.clear()
  net.sends = []
  push.mockClear()
  setSize(1280, 800)
  window.matchMedia = ((query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }) as never) as typeof window.matchMedia
  stubFullscreenApi({ supported: true })
  Page = (await import('../../app/scene/page')).default
  GlobalTimerProvider = (await import('../../src/lib/use-global-timer')).GlobalTimerProvider
})

afterEach(() => {
  cleanup()
  delete (document as { fullscreenElement?: unknown }).fullscreenElement
})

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

const sessionState = () =>
  document.querySelector('[data-scene-session]')?.getAttribute('data-scene-session')

async function renderNoSession() {
  renderRoute()
  await screen.findByRole('dialog', { name: /Library/ })
  expect(sessionState()).toBe('none')
}

describe('the scene transport row with no block running', () => {
  it('draws the five controls, and only the ones that can act', async () => {
    await renderNoSession()
    // Audio play, the block's play, mute, fullscreen, exit. Extend and end belong to a block and
    // are not drawn while none runs.
    expect(screen.getByRole('button', { name: audioPlayLabel })).toBeTruthy()
    expect(screen.getByRole('button', { name: startSessionLabel })).toBeTruthy()
    expect(screen.getByRole('button', { name: unmuteLabel })).toBeTruthy()
    expect(screen.getByRole('button', { name: fullscreenLabel })).toBeTruthy()
    expect(screen.getByRole('button', { name: exitLabel })).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: en_l6v_ambient_prefs['ambient.screen.session.extend'] }),
    ).toBeNull()
    expect(
      screen.queryByRole('button', { name: en_l6v_ambient_prefs['ambient.screen.session.end'] }),
    ).toBeNull()
  })

  it('starts a block from the play control', async () => {
    await renderNoSession()
    fireEvent.click(screen.getByRole('button', { name: startSessionLabel }))
    await waitFor(() => expect(sessionState()).toBe('running'))
    expect(net.sends).toContain('/api/focus')
    // The row now acts on the block it started, so the same control pauses it.
    expect(
      screen.getByRole('button', { name: en_l3_designer_settings['ambient.screen.pause'] }),
    ).toBeTruthy()
  })

  it('starts the scene sounds from the audio control', async () => {
    await renderNoSession()
    fireEvent.click(screen.getByRole('button', { name: audioPlayLabel }))
    await waitFor(() => expect(screen.getByRole('button', { name: audioPauseLabel })).toBeTruthy())
    // Starting the sounds is the scene's, not the block's: no session was created by it.
    expect(sessionState()).toBe('none')
    expect(net.sends).not.toContain('/api/focus')
  })

  it('mutes and unmutes with no session running', async () => {
    await renderNoSession()
    fireEvent.click(screen.getByRole('button', { name: unmuteLabel }))
    await waitFor(() => expect(screen.getByRole('button', { name: muteLabel })).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: muteLabel }))
    await waitFor(() => expect(screen.getByRole('button', { name: unmuteLabel })).toBeTruthy())
    // Volume is the scene's, not the block's.
    expect(sessionState()).toBe('none')
  })

  it('unmuting first is what the scene sounds start at', async () => {
    await renderNoSession()
    fireEvent.click(screen.getByRole('button', { name: unmuteLabel }))
    await waitFor(() => expect(screen.getByRole('button', { name: muteLabel })).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: audioPlayLabel }))
    await waitFor(() => expect(screen.getByRole('button', { name: audioPauseLabel })).toBeTruthy())
    // The sounds are playing at the volume the person set, so the row still offers Mute.
    expect(screen.getByRole('button', { name: muteLabel })).toBeTruthy()
  })

  it('asks the browser for fullscreen, and follows what the browser answers', async () => {
    await renderNoSession()
    // The control is drawn after mount, when the browser's capability has been read.
    const button = await screen.findByRole('button', { name: fullscreenLabel })
    fireEvent.click(button)
    const request = document.documentElement.requestFullscreen as unknown as ReturnType<
      typeof vi.fn
    >
    expect(request).toHaveBeenCalledTimes(1)
    // The label follows the document, not the tap: before the browser answers, it still offers
    // fullscreen.
    expect(screen.getByRole('button', { name: fullscreenLabel })).toBeTruthy()
    await act(async () => setBrowserFullscreen(true))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: exitFullscreenLabel })).toBeTruthy(),
    )
    expect(sessionState()).toBe('none')
  })

  it('does not draw a fullscreen control the platform cannot honour', async () => {
    stubFullscreenApi({ supported: false })
    await renderNoSession()
    expect(screen.queryByRole('button', { name: fullscreenLabel })).toBeNull()
    expect(screen.queryByRole('button', { name: exitFullscreenLabel })).toBeNull()
    // The rest of the row is still there: one missing capability does not cost the others.
    expect(screen.getByRole('button', { name: audioPlayLabel })).toBeTruthy()
    expect(screen.getByRole('button', { name: startSessionLabel })).toBeTruthy()
    expect(screen.getByRole('button', { name: unmuteLabel })).toBeTruthy()
    expect(screen.getByRole('button', { name: exitLabel })).toBeTruthy()
  })

  it('leaves the scene from the exit control', async () => {
    await renderNoSession()
    fireEvent.click(screen.getByRole('button', { name: exitLabel }))
    expect(push).toHaveBeenCalledWith('/focus')
  })

  it('paints the row above the scene layers and keeps the face off it', async () => {
    await renderNoSession()
    const row = document.querySelector('[data-scene-controls]')
    const face = document.querySelector('[data-scene-face]')
    expect(row).not.toBeNull()
    expect(face).not.toBeNull()
    // The row is the topmost interactive layer on the screen; the face (z-10) and the quality
    // notice (z-80, pointer-events-none) are decoration and must not sit over it.
    expect(row?.className).toContain('z-[55]')
    expect(row?.contains(face)).toBe(false)
    // And the face's tap-taking surface stops above the row (`bottom-6` + a 44px control).
    expect(face?.className).toContain('bottom-24')
    expect(face?.className).not.toContain('bottom-0')
  })
})
