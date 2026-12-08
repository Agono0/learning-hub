/**
 * The planner day surfaces as markup (spec 08.05, AMB-503/505/506). Server-rendered in the node
 * environment and asserted, the way this repo tests UI: no jsdom, no browser.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import type { PlanItem } from '@learning-hub/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MIN_RATED_SESSIONS_FOR_FIT } from '@learning-hub/core/planner/energy'
import { CloseDaySheet } from '../src/components/planner/CloseDaySheet'
import { EnergyCurveCard } from '../src/components/planner/EnergyCurveCard'
import { NightGuardSheet } from '../src/components/planner/NightGuardSheet'
import { ConflictBanner, ExamWindowBanner } from '../src/components/planner/DayBanners'
import { formatCalendarDay } from '../src/lib/app-locale'
import { renderInLocale } from './support/render-in-locale'

const TODAY = '2026-12-03'
const en = createTranslator('en')

// Server rendering escapes the characters a person reads as characters; decode the three this copy uses.
const html = (el: React.ReactElement) =>
  renderToString(el)
    .replace(/<!-- -->/g, '')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')

const item = (over: Partial<PlanItem> = {}): PlanItem => ({
  id: 'i1',
  taskId: 't1',
  date: TODAY,
  minutes: 60,
  state: 'pending',
  ...over,
})

describe('CloseDaySheet', () => {
  it('shows planned against done minutes for a day that was planned', () => {
    const out = html(
      React.createElement(CloseDaySheet, {
        items: [item({ id: 'a', state: 'done' }), item({ id: 'b', minutes: 30 })],
      }),
    )
    expect(out).toContain(en.t('planner.day.closeTitle'))
    expect(out).toContain(en.t('planner.day.closeAdherence', { planned: '90', done: '60' }))
  })

  it('says there is no adherence figure for a day nobody planned, rather than 0%', () => {
    const out = html(React.createElement(CloseDaySheet, { items: [] }))
    expect(out).toContain(en.t('planner.day.closeNoPlan'))
    // The badge is the figure. Asserting on the text "0%" instead made this fail on markup that has
    // nothing to do with adherence: the glass panel's own style carries `background-size:100% 100%`,
    // which contains "0%" and always has.
    expect(out).not.toContain('data-testid="close-day-percent"')
  })

  it('names how many times the flagged item has been carried, not how many items are flagged', () => {
    const out = html(
      React.createElement(CloseDaySheet, {
        items: [item({ state: 'carried', carryCount: 3, kind: 'Problem set' })],
      }),
    )
    // The copy is about the count on the item, not how many items are flagged.
    expect(out).toContain(en.t('planner.day.closeFlagged', { count: 3 }))
    expect(out).not.toContain('Carried 1 times')
  })

  it('renders the carried-times line in Arabic, where that message is an ICU plural', () => {
    // English ships the key as a plain string, so the selector is only interpolated and any value
    // renders. Arabic ships it as a plural block, and the plural resolver throws unless the
    // selector is a finite number - the crash this test exists for.
    const ar = createTranslator('ar')
    const out = html(
      renderInLocale(
        'ar',
        React.createElement(CloseDaySheet, {
          items: [item({ state: 'carried', carryCount: 3, kind: 'Problem set' })],
        }),
      ),
    )
    // The page formats numerals in the reader's system, so the count renders as ٣ while the catalog
    // keeps the placeholder. Compare the words, and compare the number by value rather than by
    // glyph, so this asserts the plural resolved instead of which digits the reader prefers.
    const latin = (text: string) =>
      text.replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    expect(latin(out)).toContain(latin(ar.t('planner.day.closeFlagged', { count: 3 })))
  })

  it('offers the carry and replan actions, and says nothing is open when nothing is', () => {
    const open = html(React.createElement(CloseDaySheet, { items: [item()] }))
    expect(open).toContain(en.t('planner.day.closeCarry'))
    expect(open).toContain(en.t('planner.day.closeReplan'))
    const allDone = html(React.createElement(CloseDaySheet, { items: [item({ state: 'done' })] }))
    expect(allDone).toContain(en.t('planner.day.closeEmpty'))
    const nothingPlanned = html(React.createElement(CloseDaySheet, { items: [] }))
    expect(nothingPlanned).toContain(en.t('planner.day.closeEmpty'))
  })
})

describe('ConflictBanner', () => {
  const blocks = [{ id: 'b1', startMinute: 540, endMinute: 600 }]
  const busy = [
    {
      id: 'e1',
      calendarId: 'academic',
      startMinute: 540,
      endMinute: 570,
      date: TODAY,
      title: null,
      allDay: false,
    },
  ]

  it('names the blocks it moved and where they went', () => {
    const out = html(
      React.createElement(ConflictBanner, {
        blocks,
        events: busy,
        visibleCalendars: ['academic'],
        today: TODAY,
      }),
    )
    expect(out).toContain(en.t('planner.day.conflictBanner', { count: '1' }))
    expect(out).toContain(en.t('planner.day.conflictMoved', { from: '09:00', to: '09:30' }))
  })

  it('shows the plan without busy times when the calendar could not be read', () => {
    const out = html(
      React.createElement(ConflictBanner, {
        blocks,
        events: busy,
        visibleCalendars: ['academic'],
        today: TODAY,
        calendarFailed: true,
      }),
    )
    expect(out).toContain(en.t('planner.day.conflictDegraded'))
    expect(out).not.toContain(en.t('planner.day.conflictBanner', { count: '1' }))
  })

  it('renders nothing when nothing clashes', () => {
    const out = html(
      React.createElement(ConflictBanner, {
        blocks: [{ id: 'b2', startMinute: 900, endMinute: 960 }],
        events: busy,
        visibleCalendars: ['academic'],
        today: TODAY,
      }),
    )
    expect(out).toBe('')
  })
})

describe('ExamWindowBanner', () => {
  const windows = [{ id: 'w1', name: 'Finals', from: '2026-12-01', to: '2026-12-10' }]

  it('names the window, its end and the split of the day', () => {
    const out = html(
      React.createElement(ExamWindowBanner, { windows, today: TODAY, dayMinutes: 200, items: [] }),
    )
    expect(out).toContain(en.t('planner.day.windowTitle'))
    expect(out).toContain(
      en.t('planner.day.windowBadge', {
        name: 'Finals',
        date: formatCalendarDay('2026-12-10', 'en'),
      }),
    )
    expect(out).toContain(en.t('planner.day.windowSplit', { exam: '140', other: '60' }))
  })

  it('says the window has no exam material rather than guessing', () => {
    const out = html(
      React.createElement(ExamWindowBanner, { windows, today: TODAY, dayMinutes: 200, items: [] }),
    )
    expect(out).toContain(en.t('planner.day.windowNoMaterial'))
  })

  it('renders nothing when no window covers today', () => {
    const out = html(
      React.createElement(ExamWindowBanner, {
        windows: [{ id: 'w2', name: 'Later', from: '2027-01-05', to: '2027-01-10' }],
        today: TODAY,
        dayMinutes: 200,
        items: [],
      }),
    )
    expect(out).toBe('')
  })
})

describe('NightGuardSheet', () => {
  const guard = (over: Record<string, unknown> = {}) =>
    React.createElement(NightGuardSheet, {
      today: TODAY,
      nowMinute: 23 * 60 + 45,
      sessionRunning: false,
      ...over,
    })

  it('says nothing before the stop time', () => {
    expect(html(guard({ nowMinute: 22 * 60 }))).toBe('')
  })

  it('says nothing while a session is already running, even past the stop time', () => {
    expect(html(guard({ sessionRunning: true }))).toBe('')
  })

  it('names the stop time and the three answers once the night is past it', () => {
    const out = html(
      guard({
        block: { id: '12', minutes: 45 },
        onMovedToTomorrow: async () => ({ startMinute: 360 }),
      }),
    )
    expect(out).toContain(en.t('planner.day.guardTitle'))
    expect(out).toContain(en.t('planner.day.guardBody', { time: '23:30' }))
    expect(out).toContain(en.t('planner.day.guardStart'))
    expect(out).toContain(en.t('planner.day.guardTomorrow'))
    expect(out).toContain(en.t('planner.day.guardOff'))
  })

  it('offers no move when tonight has no block left to move', () => {
    const out = html(guard())
    expect(out).toContain(en.t('planner.day.guardStart'))
    expect(out).not.toContain(en.t('planner.day.guardTomorrow'))
  })

  it('names tomorrow first commitment when there is one', () => {
    const out = html(guard({ nextCommitment: { label: 'Statistics lecture', startTime: '08:30' } }))
    expect(out).toContain(
      en.t('planner.day.guardCommitment', { label: 'Statistics lecture', time: '08:30' }),
    )
  })
})

describe('EnergyCurveCard', () => {
  const card = () =>
    html(
      React.createElement(
        QueryClientProvider,
        { client: new QueryClient() },
        React.createElement(EnergyCurveCard),
      ),
    )

  it('starts from the default curve, says how many ratings it still needs, and carries the disclaimer', () => {
    const out = card()
    expect(out).toContain(en.t('planner.day.energyDefault'))
    expect(out).toContain(en.t('planner.day.energyNeeds', { count: MIN_RATED_SESSIONS_FOR_FIT }))
    expect(out).toContain(en.t('planner.day.energyDisclaimer'))
  })

  it('keeps the chart itself left to right, because time does not mirror', () => {
    expect(card()).toContain('dir="ltr"')
  })
})
