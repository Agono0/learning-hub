import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import {
  collectVars,
  contrastRatio,
  parseColor,
  parseCssCustomProperties,
} from '@learning-hub/core/design-tokens'
import {
  BLOCK_SURFACES,
  BLOCK_SURFACE_PAIRS,
} from '@learning-hub/core/design-tokens/block-appearance'
const blocks = [
  ...parseCssCustomProperties(readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')),
  // The palette tokens (--tint, the --hub-* dark palette) live in the generated palette file, and
  // every ramp step in globals.css is a color-mix over --tint: without this file the parser has no
  // tint to mix and answers null for the whole ramp.
  ...parseCssCustomProperties(
    readFileSync(new URL('../app/theme-palettes.css', import.meta.url), 'utf8'),
  ),
]
it('keeps each block surface/body/muted/heading pair above AA in every palette and mode', () => {
  for (const palette of ['calm', 'atelier', 'forest', 'ocean', 'sunset', 'blossom', 'midnight'])
    for (const mode of ['light', 'dark'] as const) {
      const vars = collectVars(blocks, [
        ':root',
        `[data-theme='${palette}']`,
        ...(mode === 'dark' ? ['.dark'] : []),
      ])
      for (const surface of BLOCK_SURFACES) {
        const pair = BLOCK_SURFACE_PAIRS[mode][surface]
        const resolve = (name: string) => {
          const raw = name.startsWith('--') ? vars[name] : name
          const color = parseColor(raw, vars)
          // A token this parser cannot read used to reach contrastRatio as null and crash inside
          // relativeLuminance, which reads as a broken gate rather than a broken token. Name it.
          expect(color, `${palette}/${mode}/${surface}: ${name} does not parse`).not.toBeNull()
          return color!
        }
        for (const text of [pair.body, pair.muted, pair.heading]) {
          expect(
            contrastRatio(resolve(text), resolve(pair.background)),
            `${palette}/${mode}/${surface}/${text}`,
          ).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
})
