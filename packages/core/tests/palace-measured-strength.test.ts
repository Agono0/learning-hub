import { describe, expect, it } from 'vitest'
import {
  evaluateMnemonicStrength,
  measureAverageNearestLocusDistance,
  measureLocusDistinctiveness,
} from '../src/spatial'

const at = (x: number, z: number, title = `L${x}-${z}`) => ({
  position: [x, 1.6, z] as [number, number, number],
  title,
})

describe('SPR-204 measured palace strength', () => {
  it('measures the mean nearest-neighbour distance in metres', () => {
    // 0-1 are 1 m apart, 2 is 4 m from locus 1: nearest distances are 1, 1 and 3.
    const loci = [at(0, 0), at(1, 0), at(4, 0)]
    expect(measureAverageNearestLocusDistance(loci)).toBe(1.67)
  })

  it('has no spacing for fewer than two loci', () => {
    expect(measureAverageNearestLocusDistance([])).toBeNull()
    expect(measureAverageNearestLocusDistance([at(0, 0)])).toBeNull()
  })

  it('changes the strength panel when the real spacing changes', () => {
    const base = { lociCount: 3, theme: 'roman_villa' as const, distinctivenessScore: 0.88 }
    const crowded = evaluateMnemonicStrength({
      ...base,
      averageInterLocusDistance: measureAverageNearestLocusDistance([
        at(0, 0),
        at(1, 0),
        at(2, 0),
      ])!,
    })
    const spread = evaluateMnemonicStrength({
      ...base,
      averageInterLocusDistance: measureAverageNearestLocusDistance([
        at(0, 0),
        at(6, 0),
        at(12, 0),
      ])!,
    })
    expect(crowded.spatialInterferenceRisk).toBe('high')
    expect(spread.spatialInterferenceRisk).toBe('negligible')
    expect(spread.spatialRetentionMultiplier).toBeGreaterThan(crowded.spatialRetentionMultiplier)
  })

  it('counts a repeated title as not distinct, ignoring case and spacing', () => {
    const loci = [at(0, 0, 'Front door'), at(2, 0, ' front   DOOR '), at(4, 0, 'Kitchen')]
    expect(measureLocusDistinctiveness(loci)).toBe(0.33)
    expect(measureLocusDistinctiveness([at(0, 0, 'A'), at(1, 0, 'B')])).toBe(1)
    expect(measureLocusDistinctiveness([])).toBeNull()
  })
})
