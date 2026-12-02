/**
 * The planner day surfaces as markup (spec 08.05, AMB-503/505/506). Server-rendered in the node
 * environment and asserted, the way this repo tests UI: no jsdom, no browser.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import type { PlanItem } from '@learning-hub/core'
import { CloseDaySheet } from '../src/components/planner/CloseDaySheet'
import { ConflictBanner, ExamWindowBanner } from '../src/components/planner/DayBanners'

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
    expect(out).not.toContain('0%')
  })

  it('names how many times the flagged item has been carried, not how many items are flagged', () => {
    const out = html(
      React.createElement(CloseDaySheet, {
        items: [item({ state: 'carried', carryCount: 3, kind: 'Problem set' })],
      }),
    )
    // The copy is about the count on the item, not how many items are flagged.
    expect(out).toContain(en.t('planner.day.closeFlagged', { count: '3' }))
    expect(out).not.toContain('Carried 1 times')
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
    expect(out).toContain(en.t('planner.day.windowBadge', { name: 'Finals', date: '2026-12-10' }))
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
