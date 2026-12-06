/**
 * The constellation draws one frame when motion is still, and keeps its loop when physics is on.
 *
 * The loop is the only place the canvas is painted. With physics off and motion still, nothing in
 * it can change the picture except the pulse packets along the edges, so it must not schedule
 * another frame; with physics on the loop is the simulation, so it must keep scheduling.
 */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const motionOK = vi.fn<() => boolean>(() => true)
vi.mock('@/lib/motion', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  motionOK: () => motionOK(),
}))

import { ConstellationStudio } from '@/components/ConstellationStudio'

/** jsdom has no canvas; every method the paint path calls is a no-op. */
function stubCanvas(): void {
  const gradient = { addColorStop: () => {} }
  const ctx = new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === 'createRadialGradient' || prop === 'createLinearGradient')
          return () => gradient
        if (prop === 'canvas') return { width: 800, height: 600 }
        return () => {}
      },
      set: () => true,
    },
  )
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ctx) as never
}

describe('constellation frames under reduced motion', () => {
  let frames = 0
  beforeEach(() => {
    stubCanvas()
    frames = 0
    const real = window.requestAnimationFrame.bind(window)
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb: FrameRequestCallback) => {
      frames += 1
      return real(cb)
    })
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('stops scheduling when motion is still and physics is paused, and keeps going when it is not', async () => {
    motionOK.mockReturnValue(false)
    render(<ConstellationStudio />)

    // Physics starts live, so the loop must be running whatever the motion preference says.
    await waitFor(() => expect(frames).toBeGreaterThan(0))
    const whileLive = frames

    const toggle = screen.getByRole('button', { name: /Physics Live/ })
    await userEvent.click(toggle)
    await waitFor(() => expect(screen.getByRole('button', { name: /Physics Paused/ })).toBeTruthy())

    // Let any frame already scheduled drain, then the count must hold still.
    const settled = frames
    await new Promise((resolve) => setTimeout(resolve, 120))
    expect(frames - settled).toBe(0)
    expect(settled).toBeGreaterThanOrEqual(whileLive)
  })
})
