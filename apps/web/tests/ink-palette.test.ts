/**
 * The ink palette is one list, in both modes, and every pen is visible where it is drawn.
 *
 * The defect this locks: two pads carried two different sets of six hexes, and neither followed the
 * theme. `InkPad` opened on `#e2e8f0` on a panel that is always dark, and `VectorInkPad` offered
 * `#64748b` on a surface that is `bg-white/70` in light mode and near-black in dark. A pen nobody
 * can see is not a pen, and a second copy of the list is how the two drifted apart in the first
 * place - so this checks the values, and it checks that the pads still read them from here.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { contrastRatio, parseColor, type Rgb } from '@learning-hub/core/design-tokens'
import { INK_PALETTE, inkColours, inkCounterpart, inkValue } from '@/ui/ink-palette'

const here = dirname(fileURLToPath(import.meta.url))
const WEB = pathResolve(here, '..')

/** The floor for a non-text mark (WCAG 1.4.11). */
const MARK_FLOOR = 3

/**
 * The surfaces the ink is actually drawn on, read from the two pads rather than guessed:
 * - `InkPad` paints `bg-neutral-900` (#171717) in every mode: a dark ink panel.
 * - `VectorInkPad` paints `bg-white/70` over the page in light mode and `dark:bg-neutral-950/50`
 *   over the dark page, so the two extremes are a white page and a near-black one.
 */
const LIGHT_SURFACES = ['#ffffff', '#faf9f5'] // white page, and the default palette's wash
const DARK_SURFACES = ['#171717', '#0a0a0a'] // neutral-900, and neutral-950 over the dark page

function rgb(value: string): Rgb {
  const parsed = parseColor(value)
  if (!parsed) throw new Error(`not a colour: ${value}`)
  return parsed
}

describe('the ink palette', () => {
  it('is one list with a key and both halves for every pen', () => {
    expect(INK_PALETTE.length).toBeGreaterThanOrEqual(6)
    expect(new Set(INK_PALETTE.map((c) => c.key)).size).toBe(INK_PALETTE.length)
    for (const c of INK_PALETTE) {
      expect(c.light).toMatch(/^#[0-9a-f]{6}$/)
      expect(c.dark).toMatch(/^#[0-9a-f]{6}$/)
      expect(c.light).not.toBe(c.dark)
      expect(c.label.length).toBeGreaterThan(0)
    }
  })

  it('keeps every pen visible on the surface it is drawn on', () => {
    const failures: string[] = []
    for (const c of INK_PALETTE) {
      for (const surface of LIGHT_SURFACES) {
        const ratio = contrastRatio(rgb(c.light), rgb(surface))
        if (ratio < MARK_FLOOR) failures.push(`${c.key} light ${c.light} on ${surface} = ${ratio.toFixed(2)}`)
      }
      for (const surface of DARK_SURFACES) {
        const ratio = contrastRatio(rgb(c.dark), rgb(surface))
        if (ratio < MARK_FLOOR) failures.push(`${c.key} dark ${c.dark} on ${surface} = ${ratio.toFixed(2)}`)
      }
    }
    expect(failures).toEqual([])
  })

  it('opens on the strongest pen in both modes, because that is the one most marks are made with', () => {
    const strongest = (mode: 'light' | 'dark', surfaces: string[]) => {
      const entries = inkColours(mode)
      const worst = (value: string) =>
        Math.min(...surfaces.map((s) => contrastRatio(rgb(value), rgb(s))))
      const best = entries.reduce((a, b) => (worst(b.value) > worst(a.value) ? b : a))
      return best.key
    }
    expect(strongest('light', LIGHT_SURFACES)).toBe('default')
    expect(strongest('dark', DARK_SURFACES)).toBe('default')
  })

  it('resolves a pen by key, and an unknown key to the default rather than to nothing', () => {
    expect(inkValue('indigo', 'light')).toBe('#4f46e5')
    expect(inkValue('indigo', 'dark')).toBe('#818cf8')
    expect(inkValue('a-key-this-build-does-not-have', 'dark')).toBe(inkValue('default', 'dark'))
  })

  it('moves a palette pen to its other half, and leaves a colour that is not ours alone', () => {
    expect(inkCounterpart('#4f46e5', 'dark')).toBe('#818cf8')
    expect(inkCounterpart('#818cf8', 'light')).toBe('#4f46e5')
    // A document preset or an imported stroke: not in the palette, so not reinterpreted.
    expect(inkCounterpart('#123456', 'dark')).toBe('#123456')
  })
})

describe('the pads read the palette instead of keeping one', () => {
  const PADS = ['src/ui/InkPad.tsx', 'src/ui/VectorInkPad.tsx']

  it('neither pad paints a colour of its own', () => {
    // Comments are stripped first: the assertion is about what a pad paints, and a value named in
    // prose is documentation, not a second source of truth.
    const withoutComments = (text: string) =>
      text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1')
    const own: string[] = []
    for (const file of PADS) {
      for (const match of withoutComments(readFileSync(join(WEB, file), 'utf8')).matchAll(
        /#[0-9a-fA-F]{6}\b/g,
      )) {
        own.push(`${file}: ${match[0]}`)
      }
    }
    expect(own).toEqual([])
  })

  it('both pads import the palette', () => {
    for (const file of PADS) {
      expect(readFileSync(join(WEB, file), 'utf8')).toMatch(/from '\.\/ink-palette'/)
    }
  })
})
