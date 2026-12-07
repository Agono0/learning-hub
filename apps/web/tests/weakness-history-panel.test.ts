/**
 * The weakness history panel (spec 46.06 MTC-605): the day of the newest snapshot, how many days are
 * on record, and which way the leech count and the high-confidence misses moved. A lower count is an
 * improvement for both measures, so a drop has to read as improving and show a minus delta.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { weaknessTrend } from '@learning-hub/core/weakness'
import {
  WeaknessHistoryView,
  formatDelta,
  utcDay,
  type WeaknessHistoryData,
  type WeaknessSnapshotRow,
} from '../src/components/WeaknessHistoryPanel'
import { formatCalendarDay } from '../src/lib/app-locale'

const point = (over: Partial<WeaknessSnapshotRow> = {}): WeaknessSnapshotRow => ({
  day: '2026-12-01',
  totalCards: 120,
  leechCount: 8,
  overconfidentCards: 4,
  leechThreshold: 8,
  ...over,
})

/** Newest first, as the route returns them. */
const history = (snapshots: WeaknessSnapshotRow[]): WeaknessHistoryData => ({
  ok: true,
  snapshots,
  trend: weaknessTrend(snapshots),
})

const render = (data: WeaknessHistoryData, locale = 'en') =>
  renderToStaticMarkup(
    React.createElement(WeaknessHistoryView, { data, t: createTranslator(locale) }),
  )

describe('weakness history panel', () => {
  it('names the newest day and how many days are on record', () => {
    const html = render(
      history([point({ day: '2026-12-01' }), point({ day: '2026-11-30', leechCount: 10 })]),
    )
    expect(html).toContain('Last checked')
    expect(html).toContain(formatCalendarDay('2026-12-01', 'en'))
    expect(html).toContain('2 days recorded')
  })

  it('reads a fall in leeches as improving, with a minus delta', () => {
    const html = render(
      history([point({ leechCount: 6 }), point({ day: '2026-11-30', leechCount: 10 })]),
    )
    expect(html).toContain('−4')
    expect(html).toContain('improving')
    expect(html).not.toContain('worsening')
  })

  it('reads a rise in high-confidence misses as worsening', () => {
    const html = render(
      history([
        point({ overconfidentCards: 9 }),
        point({ day: '2026-11-30', overconfidentCards: 4 }),
      ]),
    )
    expect(html).toContain('+5')
    expect(html).toContain('worsening')
  })

  it('calls an unchanged count steady', () => {
    const html = render(history([point({ leechCount: 8 }), point({ day: '2026-11-30' })]))
    expect(html).toContain('steady')
  })

  it('claims no direction with a single day on record', () => {
    const html = render(history([point()]))
    expect(html).toContain('1 day recorded')
    expect(html).toContain('no comparison yet')
    expect(html).toContain('The direction appears once there are two days to compare.')
  })

  it('says nothing is recorded yet when there is no snapshot at all', () => {
    const html = render(history([]))
    expect(html).toContain('not recorded yet')
    expect(html).toContain('no days recorded')
  })

  it('states the leech threshold the newest snapshot was counted at', () => {
    expect(render(history([point({ leechThreshold: 8 })]))).toContain(
      'A card counts as a leech at 8 lapses.',
    )
  })

  it('renders the Arabic copy for the Arabic locale', () => {
    const html = render(history([point()]), 'ar')
    expect(html).toContain('تاريخ الضعف')
    expect(html).toContain('آخر فحص')
  })
})

describe('weakness history helpers', () => {
  it('files a snapshot under the UTC calendar day', () => {
    expect(utcDay(new Date('2026-12-01T23:30:00Z'))).toBe('2026-12-01')
    expect(utcDay(new Date('2026-12-02T00:30:00Z'))).toBe('2026-12-02')
  })

  it('signs a delta so a drop never reads as a rise', () => {
    expect(formatDelta(null)).toBe('—')
    expect(formatDelta(0)).toBe('0')
    expect(formatDelta(3)).toBe('+3')
    expect(formatDelta(-3)).toBe('−3')
  })
})
