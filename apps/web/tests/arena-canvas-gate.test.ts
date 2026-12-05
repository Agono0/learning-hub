/**
 * The arena canvas gate (#2594).
 *
 * The page header and `ArenaSceneManager` both say reduced-motion and e-ink readers get the DOM
 * version only. The gate was `!reducedMotion`, which reads the media query and nothing else, so an
 * e-ink reader still downloaded the three.js chunk and started the render loop. `canvasAllowed` adds
 * the repo's own `motionOK()`, which honours the e-ink theme class as well.
 */
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { canvasAllowed } from '@/lib/arena-canvas'

beforeEach(() => {
  if (typeof window.matchMedia !== 'function') {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia
  }
  document.documentElement.className = ''
})

describe('the arena canvas gate', () => {
  it('refuses the canvas on e-ink, where the media query says nothing', () => {
    document.documentElement.classList.add('theme-e-ink')
    expect(canvasAllowed(false)).toBe(false)
  })

  it('refuses it for a reduced-motion reader', () => {
    expect(canvasAllowed(true)).toBe(false)
  })

  it('allows it for a reader with neither', () => {
    expect(canvasAllowed(false)).toBe(true)
  })

  it('is the gate the page actually uses', () => {
    const page = readFileSync(new URL('../app/arena-3d/page.tsx', import.meta.url), 'utf8')
    expect(page).toContain('canvasAllowed(reducedMotion)')
  })
})
