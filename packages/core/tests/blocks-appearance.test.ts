import { expect, it } from 'vitest'
import {
  BLOCK_SPACING,
  BLOCK_SURFACES,
  BLOCK_SURFACE_PAIRS,
  blockAppearance,
} from '../src/design-tokens/block-appearance'
it('uses the middle padding and page pair, ignoring all raw style values', () => {
  expect(blockAppearance()).toEqual({ padding: 'comfortable', surface: 'page' })
  expect(
    blockAppearance({ padding: '999px', surface: 'url(evil)', color: 'red', radius: '100px' }),
  ).toEqual({ padding: 'comfortable', surface: 'page' })
  expect(BLOCK_SURFACES).toEqual(['page', 'raised', 'quiet'])
  expect(BLOCK_SPACING).toHaveLength(3)
  expect(blockAppearance({ padding: 'compact', surface: 'raised' })).toEqual({
    padding: 'compact',
    surface: 'raised',
  })
  for (const mode of ['light', 'dark'] as const)
    for (const surface of BLOCK_SURFACES) {
      expect(BLOCK_SURFACE_PAIRS[mode][surface].body).toBe('--text-body')
      expect(BLOCK_SURFACE_PAIRS[mode][surface].muted).toBe('--text-secondary')
    }
})
