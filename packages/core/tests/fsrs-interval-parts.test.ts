import { describe, expect, it } from 'vitest'
import { formatInterval, intervalParts } from '../src/fsrs.js'

const NOW = new Date('2026-12-06T00:00:00.000Z')
const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR

function due(ms: number): string {
  return new Date(NOW.getTime() + ms).toISOString()
}

/** The implementation formatInterval had before intervalParts existed, kept here as the oracle. */
function legacyFormatInterval(dueAtIso: string, now: Date = new Date()): string {
  const diffMs = Math.max(0, Date.parse(dueAtIso) - now.getTime())
  if (diffMs < 60_000) return '<1m'
  const mins = Math.round(diffMs / 60_000)
  if (mins < 60) return `${mins}m`
  const hours = Math.round(diffMs / 3_600_000)
  if (hours < 24) return `${hours}h`
  const days = Math.round(diffMs / DAY)
  if (days < 30) return `${days}d`
  if (days < 365) return `${Math.round((days / 30) * 10) / 10}mo`
  return `${Math.round((days / 365) * 10) / 10}y`
}

describe('intervalParts', () => {
  it('reports under a minute as lessThanOne rather than as a number', () => {
    expect(intervalParts(due(30_000), NOW)).toEqual({
      count: null,
      unit: 'minute',
      lessThanOne: true,
    })
  })

  it('splits minutes, hours and days', () => {
    expect(intervalParts(due(10 * MIN), NOW)).toEqual({
      count: 10,
      unit: 'minute',
      lessThanOne: false,
    })
    expect(intervalParts(due(4 * HOUR), NOW)).toEqual({
      count: 4,
      unit: 'hour',
      lessThanOne: false,
    })
    expect(intervalParts(due(6 * DAY), NOW)).toEqual({
      count: 6,
      unit: 'day',
      lessThanOne: false,
    })
  })

  it('splits months and years to one decimal', () => {
    expect(intervalParts(due(45 * DAY), NOW)).toEqual({
      count: 1.5,
      unit: 'month',
      lessThanOne: false,
    })
    expect(intervalParts(due(438 * DAY), NOW)).toEqual({
      count: 1.2,
      unit: 'year',
      lessThanOne: false,
    })
  })

  it('treats a past due date as zero, like formatInterval does', () => {
    expect(intervalParts(due(-5 * DAY), NOW)).toEqual({
      count: null,
      unit: 'minute',
      lessThanOne: true,
    })
  })

  it('gives formatInterval the same string it gave before, for every offset', () => {
    const offsets = [
      0,
      30_000,
      59_999,
      MIN,
      10 * MIN,
      59 * MIN,
      HOUR,
      4 * HOUR,
      23 * HOUR,
      DAY,
      6 * DAY,
      29 * DAY,
      45 * DAY,
      364 * DAY,
      365 * DAY,
      438 * DAY,
      4000 * DAY,
    ]
    for (const offset of offsets) {
      expect(formatInterval(due(offset), NOW)).toBe(legacyFormatInterval(due(offset), NOW))
    }
  })

  it('carries no unit letter of its own, so a locale can supply one', () => {
    const parts = intervalParts(due(10 * MIN), NOW)
    expect(JSON.stringify(parts)).not.toMatch(/[a-z]m"|"h"|"d"|"mo"|"y"/)
    expect(Object.keys(parts).sort()).toEqual(['count', 'lessThanOne', 'unit'])
  })
})
