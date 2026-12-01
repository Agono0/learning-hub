/** Widget density variants (DSG-903). */
import { describe, expect, it } from 'vitest'
import {
  DENSITIES,
  defaultDensityFor,
  densityRender,
  isDensity,
  labelLineCap,
  minimalHidesValue,
  resolveDensity,
} from '../src/designer/density'

describe('variants', () => {
  it('paints title, value and supporting line by variant', () => {
    expect(DENSITIES).toEqual(['comfortable', 'compact', 'minimal'])
    expect(densityRender('comfortable')).toMatchObject({
      showTitle: true,
      showValue: true,
      showSupportingLine: true,
    })
    expect(densityRender('compact')).toMatchObject({
      showTitle: true,
      showValue: true,
      showSupportingLine: false,
    })
    expect(densityRender('minimal')).toMatchObject({
      showTitle: false,
      showValue: true,
      titleAsTooltip: true,
    })
    expect(isDensity('compact')).toBe(true)
    expect(isDensity('dense')).toBe(false)
  })

  it('keeps an accessible name at minimal density', () => {
    expect(densityRender('minimal').requiresAccessibleName).toBe(true)
  })

  it('carries no query or data field, so density cannot change the query', () => {
    expect(Object.keys(densityRender('minimal')).sort()).toEqual(
      [
        'requiresAccessibleName',
        'showSupportingLine',
        'showTitle',
        'showValue',
        'titleAsTooltip',
      ].sort(),
    )
  })

  it('defaults from the placement size', () => {
    expect(defaultDensityFor({ w: 6, h: 4 })).toBe('comfortable')
    expect(defaultDensityFor({ w: 3, h: 2 })).toBe('compact')
    expect(defaultDensityFor({ w: 1, h: 1 })).toBe('minimal')
  })
})

describe('limits', () => {
  it('refuses minimal for a chart and explains it', () => {
    expect(resolveDensity('minimal', 'chart')).toEqual({
      density: 'compact',
      explanation: 'smallest-readable',
    })
    expect(resolveDensity('minimal', 'text')).toEqual({ density: 'minimal', explanation: null })
    expect(resolveDensity('comfortable', 'chart')).toEqual({
      density: 'comfortable',
      explanation: null,
    })
  })

  it('gives Arabic labels a second line', () => {
    expect(labelLineCap('compact', 'ar-EG')).toBe(2)
    expect(labelLineCap('compact', 'en-US')).toBe(1)
    expect(labelLineCap('minimal', 'ar-EG')).toBe(1)
  })

  it('never hides a value with no alternative', () => {
    expect(minimalHidesValue('', '')).toBe(true)
    expect(minimalHidesValue('12', '')).toBe(false)
  })
})
