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
const blocks = parseCssCustomProperties(
  readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8'),
)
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
        const resolve = (name: string) =>
          parseColor(name.startsWith('--') ? vars[name] : name, vars)!
        for (const text of [pair.body, pair.muted, pair.heading]) {
          expect(
            contrastRatio(resolve(text), resolve(pair.background)),
            `${palette}/${mode}/${surface}/${text}`,
          ).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
})
