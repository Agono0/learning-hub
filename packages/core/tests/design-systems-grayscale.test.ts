/** Meaning that must survive without hue (MKT-401). */
import { describe, expect, it } from 'vitest'
import {
  STATUS_MIN_DISTANCE,
  chartSeries,
  grayscaleDistance,
  grayscaleToggle,
  markOptions,
  statusAdvisories,
  toGrayscale,
} from '../src/design-systems/grayscale'

describe('grayscale conversion', () => {
  it('turns a colour into a gray of the same lightness', () => {
    const gray = toGrayscale({ r: 255, g: 0, b: 0 })
    expect(gray.r).toBe(gray.g)
    expect(gray.g).toBe(gray.b)
    expect(gray.r).toBeGreaterThan(0)
  })

  it('keeps black and white at the ends', () => {
    expect(toGrayscale({ r: 0, g: 0, b: 0 })).toEqual({ r: 0, g: 0, b: 0 })
    expect(toGrayscale({ r: 255, g: 255, b: 255 })).toEqual({ r: 255, g: 255, b: 255 })
  })

  it('measures how far apart two colours look without hue', () => {
    expect(grayscaleDistance({ r: 255, g: 0, b: 0 }, { r: 255, g: 0, b: 0 })).toBe(0)
    const near = grayscaleDistance({ r: 26, g: 127, b: 55 }, { r: 26, g: 127, b: 56 })
    const far = grayscaleDistance({ r: 26, g: 127, b: 55 }, { r: 253, g: 226, b: 225 })
    expect(near).toBeLessThan(STATUS_MIN_DISTANCE)
    expect(far).toBeGreaterThan(STATUS_MIN_DISTANCE)
  })
})

describe('status advisories', () => {
  it('warns about two status colours that are too close in grayscale, without blocking', () => {
    const advisories = statusAdvisories([
      { id: 'success', value: '#1a7f37' },
      { id: 'danger', value: '#1a7f38' },
    ])
    expect(advisories.length).toBeGreaterThan(0)
    expect(advisories[0].blocking).toBe(false)
    expect(advisories[0].pair).toEqual(['success', 'danger'])
    expect(advisories[0].key).toBe('design.grayscale.closeStatus')
  })

  it('says nothing about a light and a dark status colour', () => {
    expect(
      statusAdvisories([
        { id: 'success', value: '#0a7f37' },
        { id: 'danger', value: '#fde2e1' },
      ]),
    ).toEqual([])
  })

  it('skips a value it cannot parse instead of throwing', () => {
    expect(
      statusAdvisories([
        { id: 'broken', value: 'not-a-colour' },
        { id: 'ok', value: '#123456' },
      ]),
    ).toEqual([])
  })

  it('links every advisory to the pair it names', () => {
    const advisories = statusAdvisories(
      [
        { id: 'a', value: '#1a7f37' },
        { id: 'b', value: '#1a7f38' },
        { id: 'c', value: '#000000' },
      ],
      1,
    )
    expect(advisories.every((advisory) => advisory.pair.length === 2)).toBe(true)
  })
})

describe('charts', () => {
  it('gives every series a pattern that cannot be removed', () => {
    const series = chartSeries(5)
    expect(series.map((entry) => entry.pattern)).toEqual([
      'solid',
      'diagonal',
      'dots',
      'crosshatch',
      'solid',
    ])
    expect(series.every((entry) => entry.removable === false)).toBe(true)
  })

  it('returns nothing for no series', () => {
    expect(chartSeries(0)).toEqual([])
  })
})

describe('marks and the toggle', () => {
  it('offers a non colour emphasis when the mark colour fails', () => {
    expect(markOptions(true)).toEqual(['underline', 'weight'])
    expect(markOptions(false)).toEqual([])
  })

  it('keeps the grayscale check advisory in the preflight', () => {
    expect(grayscaleToggle()).toEqual({ available: true, inPreflight: true, blocking: false })
  })
})
