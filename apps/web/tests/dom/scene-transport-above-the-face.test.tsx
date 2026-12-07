/**
 * The scene screen's transport row is the topmost interactive layer, and every control in it says
 * something true (#6864).
 *
 * Three things are asserted here, each of which was wrong on `main` at `dd9bfa01f`:
 *
 * - The row paints above the face's tap surface, and the face's surface stops above the row. The
 *   face was `bottom-0 z-10 pointer-events-auto` and the row had no z-index, so the face took every
 *   tap in the row's band before a button saw one. A DOM test cannot see an occluder, so what this
 *   asserts is the two facts that produced it, not the hit-test: the row's layer and the surface's
 *   bottom edge.
 * - The fullscreen control is drawn only where the platform has the API, and its state follows
 *   `fullscreenchange`. It used to set itself to on right after asking, so a refused request left a
 *   button claiming the screen was full.
 * - The audio control is handed the mixer the mute control set, not the saved one. Unmuting applied
 *   the engine mixer and then handed the control the stored zero, so play came back silent while the
 *   button said sound was on.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDefaultScene } from '@learning-hub/core/ambient/scene'

// Hoisted: the mock factory below runs when `SceneScreen` imports the control, which is before the
// module body's own `const`s have been evaluated.
const seen = vi.hoisted(() => ({ volumes: [] as number[] }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
  usePathname: () => '/scene',
  useSearchParams: () => new URLSearchParams(''),
}))

vi.mock('../../src/components/ambient/SceneAudioControl', () => ({
  SceneAudioControl: ({ mixer }: { mixer: { masterVolume: number } }) => {
    seen.volumes.push(mixer.masterVolume)
    return <div data-testid="audio-control" data-volume={String(mixer.masterVolume)} />
  },
}))

vi.mock('../../src/lib/transport', () => ({
  apiGet: (url: string) =>
    Promise.resolve(url.startsWith('/api/tasks') ? { tasks: [] } : { quotes: [] }),
  apiSend: () => Promise.resolve({ ok: true }),
  HubApiError: class extends Error {},
}))

import { SceneScreen } from '../../src/components/ambient/SceneScreen'

function draw() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <SceneScreen scene={createDefaultScene('library', 'Library')} onExit={() => undefined} />
    </QueryClientProvider>,
  )
}

const faceSurface = () => document.querySelector('[data-fallback]')
const row = () => screen.getByTestId('audio-control').parentElement
const labels = () => screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? '')

beforeEach(() => {
  window.localStorage.clear()
  seen.volumes.length = 0
  // A platform with no fullscreen API is the default here, so the capability cases do not depend on
  // what this DOM implementation happens to ship. The cases that need one stub it themselves.
  Object.defineProperty(document.documentElement, 'requestFullscreen', {
    configurable: true,
    value: undefined,
  })
})

afterEach(() => {
  cleanup()
  // The fullscreen cases patch the document; leave it as the next case found it.
  Reflect.deleteProperty(document.documentElement, 'requestFullscreen')
  Reflect.deleteProperty(document, 'fullscreenElement')
  Reflect.deleteProperty(document, 'fullscreenEnabled')
})

describe('scene transport row', () => {
  it('paints above the face, and the face stops above the row', () => {
    draw()
    const surface = faceSurface()
    expect(surface).not.toBeNull()
    const rowBox = row()
    expect(rowBox).not.toBeNull()

    // The row is in the same stacking context as the face and above it: `z-[55]` over the face's
    // `z-10`, which is the value the screen's other floating controls already use.
    expect(rowBox!.className).toContain('z-[55]')
    expect(surface!.className).toContain('z-10')

    // The surface's bottom edge is above the row's band, so nothing decorative sits over it.
    expect(surface!.className).toContain('bottom-24')
    expect(surface!.className).not.toContain('bottom-0')
  })

  it('draws no fullscreen control on a platform without the API', () => {
    draw()
    expect(labels().some((l) => /fullscreen/i.test(l))).toBe(false)
  })

  it('does not claim fullscreen when the browser refuses, and follows fullscreenchange', () => {
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      configurable: true,
      value: vi.fn(() => Promise.reject(new Error('not allowed'))),
    })
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true })
    draw()

    const enter = () => labels().find((l) => /fullscreen/i.test(l) && !/exit/i.test(l))
    expect(enter()).toBeTruthy()
    fireEvent.click(screen.getByLabelText(enter()!))

    // The request was refused, so the control still says what is true.
    expect(labels().some((l) => /exitfullscreen/i.test(l))).toBe(false)

    // The browser's own answer is what moves it.
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      value: document.documentElement,
    })
    fireEvent(document, new Event('fullscreenchange'))
    expect(labels().some((l) => /exitfullscreen/i.test(l))).toBe(true)
  })

  it('hands the audio control the volume the mute control set, not the saved zero', () => {
    draw()
    // A fresh scene saves a master volume of 0, so the control starts muted.
    expect(seen.volumes.at(-1) ?? -1).toBe(0)

    const unmute = labels().find((l) => /unmute/i.test(l))
    expect(unmute).toBeTruthy()
    fireEvent.click(screen.getByLabelText(unmute!))

    // Before the fix this stayed 0: the engine got 0.5 and the control was handed `scene.mixer`
    // again, so the next play started from silence while the button said sound was on.
    expect(seen.volumes.at(-1) ?? -1).toBeGreaterThan(0)
  })
})
