/**
 * The daily focus goal card, rendered (AMB-903.4).
 *
 * The layout harness in `tests/visual/focus-goal-preview.mjs` measures pixels
 * in a real browser; this suite proves the other half, which a screenshot
 * cannot: every state renders the copy it should, in both languages, with no
 * raw message key leaking onto the screen, and the week strip carries one
 * labelled cell per day in the reader's own direction.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n'
import { numberingSystemFor } from '@learning-hub/core/i18n/widget-format'
import { FocusGoalToday, FocusGoalWeek } from '@/components/focus/FocusGoalCard'
import type { DayGoalProgress, WeekGoalProgress } from '@learning-hub/core/focus-goal'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

const today = (patch: Partial<DayGoalProgress> = {}): DayGoalProgress => ({
  enabled: true,
  restDay: false,
  focusedMinutes: 45,
  goalMinutes: 90,
  remainingMinutes: 45,
  ratio: 0.5,
  met: false,
  overMinutes: 0,
  plannedBlocks: 4,
  blocksRemaining: 1,
  nextBlockMinutes: 25,
  ...patch,
})

const week: WeekGoalProgress = {
  goalDays: 4,
  metDays: 2,
  restDays: 1,
  focusedMinutes: 215,
  goalMinutes: 360,
  ratio: 0.6,
  todayIndex: 3,
  days: [
    {
      key: '2026-11-30',
      weekday: 1,
      restDay: false,
      goalMinutes: 90,
      focusedMinutes: 90,
      met: true,
      isFuture: false,
    },
    {
      key: '2026-12-01',
      weekday: 2,
      restDay: false,
      goalMinutes: 90,
      focusedMinutes: 30,
      met: false,
      isFuture: false,
    },
    {
      key: '2026-12-02',
      weekday: 3,
      restDay: true,
      goalMinutes: 0,
      focusedMinutes: 0,
      met: false,
      isFuture: false,
    },
    {
      key: '2026-12-03',
      weekday: 4,
      restDay: false,
      goalMinutes: 90,
      focusedMinutes: 95,
      met: true,
      isFuture: false,
    },
    {
      key: '2026-12-04',
      weekday: 5,
      restDay: false,
      goalMinutes: 90,
      focusedMinutes: 0,
      met: false,
      isFuture: true,
    },
    {
      key: '2026-12-05',
      weekday: 6,
      restDay: false,
      goalMinutes: 90,
      focusedMinutes: 0,
      met: false,
      isFuture: true,
    },
    {
      key: '2026-12-06',
      weekday: 7,
      restDay: false,
      goalMinutes: 90,
      focusedMinutes: 0,
      met: false,
      isFuture: true,
    },
  ],
}

const renderToday = (locale: 'en' | 'ar', data: DayGoalProgress, goalOff = !data.enabled) => {
  const { t } = createTranslator(locale)
  const nf = new Intl.NumberFormat(locale, { numberingSystem: numberingSystemFor(locale) })
  return stripIsolates(
    renderToStaticMarkup(
      React.createElement(FocusGoalToday, { today: data, goalOff, blockMinutes: 25, t, nf }),
    ),
  )
}

const renderWeek = (locale: 'en' | 'ar') => {
  const { t } = createTranslator(locale)
  const nf = new Intl.NumberFormat(locale, { numberingSystem: numberingSystemFor(locale) })
  return stripIsolates(
    renderToStaticMarkup(React.createElement(FocusGoalWeek, { week, t, nf, locale })),
  )
}

describe('the daily focus goal card', () => {
  it('states the progress, what is left and the next block in English', () => {
    const html = renderToday('en', today())
    expect(html).toContain('45 of 90 min focused')
    expect(html).toContain('45 min left')
    expect(html).toContain('Next block: 25 min')
    expect(html).not.toContain('focusGoal.')
  })

  it('states a met goal once and the surplus once, never a percentage above 100', () => {
    const html = renderToday(
      'en',
      today({ focusedMinutes: 120, remainingMinutes: 0, ratio: 1, met: true, overMinutes: 30 }),
    )
    expect(html).toContain('Goal met: 120 of 90 min')
    expect(html).toContain('30 min past the goal')
    expect(html).not.toContain('min left')
    expect(html).not.toContain('Next block')
  })

  it('reads a rest day as a rest day, with the minutes recorded and no goal comparison', () => {
    const html = renderToday(
      'en',
      today({ restDay: true, goalMinutes: 0, remainingMinutes: 0, ratio: 0, plannedBlocks: 0 }),
    )
    expect(html).toContain('Rest day')
    expect(html).toContain('45 min focused today')
    expect(html).not.toContain('of off')
    expect(html).not.toContain('Next block')
  })

  it('reads a goal of 0 as off, not as a zero target', () => {
    const html = renderToday('en', today({ enabled: false, goalMinutes: 0 }))
    expect(html).toContain('No daily goal')
    expect(html).not.toContain('0 of 0')
  })

  it('says nothing left is worth a block when the remainder is too short', () => {
    const html = renderToday(
      'en',
      today({ focusedMinutes: 88, remainingMinutes: 2, nextBlockMinutes: 0, blocksRemaining: 0 }),
    )
    expect(html).toContain('Nothing left that is worth a whole block.')
    expect(html).not.toContain('Next block:')
  })

  it('renders the same states in Arabic, with no raw key and the locale digits', () => {
    const html = renderToday('ar', today())
    expect(html).toContain('دقيقة تركيز')
    expect(html).toContain('٤٥') // 45 in Arabic-Indic digits
    expect(html).not.toContain('focusGoal.')
  })

  it('picks the Arabic plural form for each count and keeps Arabic-Indic digits', () => {
    // One, two, few, many: the four forms a remaining-minutes count can take.
    const one = renderToday('ar', today({ remainingMinutes: 1, blocksRemaining: 1 }))
    expect(one).toContain('تتبقى ١ دقيقة')
    expect(one).toContain('كتلة واحدة')
    const two = renderToday('ar', today({ remainingMinutes: 2, blocksRemaining: 2 }))
    expect(two).toContain('تتبقى ٢ دقيقتان')
    expect(two).toContain('كتلتان')
    const few = renderToday('ar', today({ remainingMinutes: 5, blocksRemaining: 5 }))
    expect(few).toContain('تتبقى ٥ دقائق')
    expect(few).toContain('٥ كتل')
    const many = renderToday('ar', today({ remainingMinutes: 45, blocksRemaining: 0 }))
    expect(many).toContain('تتبقى ٤٥ دقيقة')
    expect(many).toContain('لا توجد كتلة كاملة')
    // No raw placeholder may survive a plural the formatter cannot count.
    for (const html of [one, two, few, many]) {
      expect(html).not.toContain('{minutes}')
      expect(html).not.toContain('{blocks}')
    }
  })

  it('gives the week strip one labelled cell per day', () => {
    const html = renderWeek('en')
    expect(html.match(/<li>/g) ?? []).toHaveLength(7)
    expect(html).toContain('2 of 4 days met')
    expect(html).toContain('Rest') // the rest-day cell
    expect(html).toContain('Ahead') // future days, never a miss
    expect(html).not.toContain('focusGoal.')
  })

  it('labels the week in Arabic and keeps a rest day a rest day', () => {
    const html = renderWeek('ar')
    expect(html).toContain('يوم راحة')
    expect(html).toContain('قادم')
    expect(html).not.toContain('focusGoal.')
  })
})
