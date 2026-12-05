import { describe, expect, it } from 'vitest'
import {
  CATCH_UP_DAYS,
  CONTINUE_LIMIT,
  HOME_SECTION_ORDER,
  MAX_HOME_SECTIONS,
  buildHome,
  type HomePageRow,
  type HomeSection,
} from '../src/pages/home'

// PGS-550 and PGS-551: only sections with something in them, in a fixed order, never more than seven.
const DAY = 86_400_000
const NOW = 1_800_000_000_000

const page = (id: string, updatedAt: number, extra: Partial<HomePageRow> = {}): HomePageRow => ({
  id,
  title: `Page ${id}`,
  updatedAt,
  ...extra,
})

const kinds = (sections: HomeSection[]) => sections.map((section) => section.kind)

describe('the workspace home', () => {
  it('keeps the fixed order and drops a section that has nothing in it', () => {
    const { sections } = buildHome({
      pages: [page('a', NOW)],
      daily: { id: 'd', title: 'Today' },
      todayKey: '2026-12-03',
      now: NOW,
    })
    expect(kinds(sections)).toEqual(['continue', 'today'])
    const places = kinds(sections).map((kind) => HOME_SECTION_ORDER.indexOf(kind))
    expect(places.every((place) => place >= 0)).toBe(true)
    expect([...places].sort((a, b) => a - b)).toEqual(places)
  })

  it('shows the three most recent under Continue and carries on under Recent', () => {
    const pages = Array.from({ length: 12 }, (_, i) => page(`p${i}`, NOW - i * 1_000))
    const { sections } = buildHome({ pages, daily: null, todayKey: 'k', now: NOW })
    expect(CONTINUE_LIMIT).toBe(3)
    expect(sections.find((s) => s.kind === 'continue')!.pages.map((p) => p.id)).toEqual([
      'p0',
      'p1',
      'p2',
    ])
    expect(sections.find((s) => s.kind === 'recent')!.pages.map((p) => p.id)).toEqual([
      'p3',
      'p4',
      'p5',
      'p6',
      'p7',
      'p8',
      'p9',
    ])
  })

  it('puts a page under Catch up only when nobody touched it for thirty days, and stops at five', () => {
    // Fixed ages, not derived from the constant: a test that scales with the number it checks
    // passes when the number moves, which is the defect this case exists to catch.
    const stale = Array.from({ length: 6 }, (_, i) => page(`s${i}`, NOW - 31 * DAY - i))
    const { sections } = buildHome({
      pages: [...stale, page('edge', NOW - 29 * DAY)],
      daily: null,
      todayKey: 'k',
      now: NOW,
    })
    expect(CATCH_UP_DAYS).toBe(30)
    const catchUp = sections.find((s) => s.kind === 'catch-up')!
    expect(catchUp.pages).toHaveLength(5)
    expect(catchUp.pages.map((p) => p.id)).not.toContain('edge')
  })

  it('always shows Today, naming the day even when there is no daily page', () => {
    const { sections, empty } = buildHome({
      pages: [],
      daily: null,
      todayKey: '2026-12-03',
      now: NOW,
    })
    const today = sections.find((s) => s.kind === 'today')!
    expect(today.pages).toEqual([])
    expect(today.note).toBe('2026-12-03')
    expect(empty).toBe(true)
  })

  it('never grows past seven sections, even when every section has something', () => {
    const pages = [
      page('fav', NOW, { favorite: true }),
      page('old', NOW - (CATCH_UP_DAYS + 1) * DAY),
      ...Array.from({ length: 10 }, (_, i) => page(`r${i}`, NOW - i)),
    ]
    const { sections } = buildHome({
      pages,
      daily: { id: 'd', title: 'Today' },
      todayKey: 'k',
      now: NOW,
      reviewsDue: [page('rv', NOW)],
      reminders: [{ id: 'rm', title: 'Reminder' }],
    })
    expect(sections.length).toBeLessThanOrEqual(MAX_HOME_SECTIONS)
    expect(kinds(sections)).toEqual([
      'continue',
      'today',
      'favorites',
      'recent',
      'catch-up',
      'reviews-due',
      'reminders',
    ])
  })
})
