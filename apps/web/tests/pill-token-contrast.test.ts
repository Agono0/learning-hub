import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * The accent pill's two tokens must stay readable in every palette (#5136).
 *
 * `app/schedule/page.tsx:357` paints the "Move to today" pill with `bg-(--ac-soft)` and
 * `text-(--ac-deep)`; the same pair is used by every soft accent chip. It is 12px medium text, so
 * WCAG AA asks 4.5:1. The pair measured 1.65:1 in the render harness, which turned out to be the
 * harness's stylesheet missing the utility, not the palette: the tokens themselves give 7.66:1 in
 * calm light and 7.82:1 in atelier dark. This test holds the tokens to the ratio so a palette edit
 * cannot quietly sink below it, and so a low harness reading can be told apart from a real one.
 */

const here = dirname(fileURLToPath(import.meta.url))
const WEB = pathResolve(here, '..')
const { palettes } = JSON.parse(readFileSync(join(WEB, 'src/ui/theme/palettes.json'), 'utf8'))

const MIN = 4.5

const luminance = (hex) => {
  const value = hex.replace('#', '')
  const channels = [0, 2, 4].map((at) => Number.parseInt(value.slice(at, at + 2), 16) / 255)
  const linear = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  const [r, g, b] = linear
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const ratio = (foreground, background) => {
  const a = luminance(foreground)
  const b = luminance(background)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

describe('the accent pill pair', () => {
  const names = Object.keys(palettes)

  it('has palettes to check', () => {
    expect(names.length).toBeGreaterThan(0)
  })

  for (const name of names) {
    it(`${name}: --ac-deep on --ac-soft reaches ${MIN}:1`, () => {
      const tokens = palettes[name]
      const deep = tokens['--ac-deep']
      const soft = tokens['--ac-soft']
      expect(deep, `${name} declares --ac-deep`).toBeTruthy()
      expect(soft, `${name} declares --ac-soft`).toBeTruthy()
      const measured = ratio(deep, soft)
      expect(measured, `${name}: ${deep} on ${soft} is ${measured.toFixed(2)}:1`).toBeGreaterThanOrEqual(
        MIN,
      )
    })
  }
})
