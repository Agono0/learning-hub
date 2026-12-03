/** What a pack must declare (spec 08 file 35, AMB-3300). */
import { describe, expect, it } from 'vitest'
import {
  MANIFEST_SCHEMA_FILE,
  dependenciesDeclared,
  missingFields,
  reviewRefusal,
  shownInDetails,
} from '../src/audio/pack-rules/manifest-rules'

const sound = {
  kind: 'sound' as const,
  layers: [{ file: 'rain.ogg', loopStart: 0, loopEnd: 100, loudnessLufs: -18 }],
}
const scene = {
  kind: 'scene' as const,
  assets: ['bg.webp'],
  stillFrame: 'still.webp',
  movingLayerCount: 2,
  frameBudgetMs: 16,
}

describe('missing fields', () => {
  it('accepts a complete sound pack and a complete scene', () => {
    expect(missingFields(sound)).toEqual([])
    expect(missingFields(scene)).toEqual([])
  })

  it('names a layer without loop points or loudness', () => {
    expect(missingFields({ kind: 'sound', layers: [{ file: 'a.ogg' }] })).toEqual([
      'layers[0].loopPoints',
      'layers[0].loudness',
    ])
  })

  it('requires a still frame and the motion fields on a scene', () => {
    expect(missingFields({ kind: 'scene', assets: ['bg.webp'] })).toEqual([
      'stillFrame',
      'movingLayerCount',
      'frameBudgetMs',
    ])
  })
})

describe('review', () => {
  it('refuses an incomplete manifest with the missing field named', () => {
    expect(reviewRefusal(sound)).toBeNull()
    expect(reviewRefusal({ kind: 'scene', assets: ['bg.webp'] })).toMatch(/stillFrame/)
  })

  it('declares dependencies and shows the manifest in the details panel', () => {
    expect(dependenciesDeclared({ ...sound, dependencies: ['pack:rain'] })).toEqual(['pack:rain'])
    expect(shownInDetails()).toBe(true)
    expect(MANIFEST_SCHEMA_FILE).toBe('pack-rules/manifest-schema.ts')
  })
})
