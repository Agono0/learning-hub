import { describe, expect, it } from 'vitest'
import { QUALITY_PROFILES, diffQuality } from '../src/lib/three/world-quality'

describe('QUALITY_PROFILES', () => {
  it('pins the three profiles', () => {
    expect(QUALITY_PROFILES.high).toEqual({
      pixelRatio: 2,
      shadowMapSize: 2048,
      bloom: true,
      clouds: 7,
      fireflies: 44,
    })
    expect(QUALITY_PROFILES.medium).toMatchObject({ bloom: false, clouds: 4, fireflies: 24 })
    expect(QUALITY_PROFILES.low).toMatchObject({ bloom: false, clouds: 2, fireflies: 0 })
  })
})

describe('diffQuality', () => {
  it('turns off shadow, bloom and fireflies going to low', () => {
    const c = diffQuality('high', 'low')
    expect(c).toEqual({
      rebuildAtmosphere: true,
      enableBloom: false,
      disableBloom: true,
      castShadow: false,
    })
  })

  it('builds bloom when going up to high', () => {
    expect(diffQuality('medium', 'high')).toMatchObject({
      enableBloom: true,
      disableBloom: false,
      castShadow: true,
      rebuildAtmosphere: true,
    })
  })

  it('changes nothing for the same quality', () => {
    expect(diffQuality('medium', 'medium')).toEqual({
      rebuildAtmosphere: false,
      enableBloom: false,
      disableBloom: false,
      castShadow: true,
    })
  })
})
