/**
 * The dashboard's block vocabulary in both languages.
 *
 * `blocks.tsx` shipped two English literals with no key: the open-now mark on an expanded stop
 * action, and the hidden-on-this-page note under a block the reader has hidden. Both are chrome on
 * the Today dashboard, so both follow the dashboard's own `c('dash.*', fallback)` copy.
 *
 * Two controls, because a key that resolves is not the same as a screen that reads right: the Arabic
 * render must show Arabic and the English render must still show English.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { CATALOGS } from '@learning-hub/core/i18n/index'
import { makeDashCopy } from '../../src/lib/dashboard-copy'
import type { DashboardData } from '../../src/server/handlers/dashboard/route'

const state = vi.hoisted(() => ({ locale: 'ar' }))

// The strings themselves come from the catalogs: a test that types a live catalog string keeps
// asserting the old sentence after the copy changes (scripts/check-copy-literals.mjs).
const EN_OPEN = CATALOGS.en['dash.systems.openNow']
const EN_HIDDEN = CATALOGS.en['dash.systems.hiddenOnThisPage']
const AR_OPEN = CATALOGS.ar['dash.systems.openNow']
const AR_HIDDEN = CATALOGS.ar['dash.systems.hiddenOnThisPage']

vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: (id: string) => (id === 'language.locale' ? state.locale : 'latn'),
  writeStoredSetting: () => undefined,
}))

import {
  ActionSurface,
  Editable,
  WidgetBlock,
  actionFacts,
} from '../../src/components/dashboard/systems/blocks'

const plain = (text: string): string => text.replace(/[\u2066-\u2069\u200e\u200f\u061c]/g, '')

const data: DashboardData = {
  dueCount: 0,
  streak: { current: 0, best: 0, freezes: 0, weekendAmulet: false, lastActiveDate: null },
  xpTotal: 0,
  xpToday: 0,
  quote: null,
  quest: null,
  freshStart: false,
  dateKey: '2026-12-01',
  openLoops: [],
  agenda: [],
  notifications: [],
  focusMinutesToday: 0,
  reviewsToday: 0,
  reviewTarget: 20,
  runningFocus: null,
}

const noop = () => undefined

beforeEach(() => {
  cleanup()
  state.locale = 'ar'
})
afterEach(() => cleanup())

const hiddenBlock = () =>
  render(
    <Editable
      edit
      label={CATALOGS.en['exam.review.title']}
      canUp={false}
      canDown={false}
      hidden
      canHide={false}
      onUp={noop}
      onDown={noop}
      onHide={noop}
    >
      <div>child</div>
    </Editable>,
  )

const openStopAction = () => {
  const facts = actionFacts('action-review', data, makeDashCopy('ar', 'latn'))
  if (!facts) throw new Error('the review action should exist for this payload')
  render(<ActionSurface facts={facts} shape="stop" open onToggle={noop} />)
}

describe('the dashboard block chrome', () => {
  it('is Arabic on an Arabic screen', () => {
    hiddenBlock()
    expect(plain(document.body.textContent ?? '')).toContain(AR_HIDDEN)
    cleanup()
    openStopAction()
    const body = plain(document.body.textContent ?? '')
    expect(body).toContain(AR_OPEN)
    expect(body).not.toContain(EN_HIDDEN)
    expect(body).not.toContain(EN_OPEN)
  })

  it('is still English on an English screen', () => {
    state.locale = 'en'
    hiddenBlock()
    expect(plain(document.body.textContent ?? '')).toContain(EN_HIDDEN)
    cleanup()
    openStopAction()
    expect(plain(document.body.textContent ?? '')).toContain(EN_OPEN)
  })
})

/**
 * A crashed widget names itself through the catalog too. `WidgetBlock` handed the error boundary the
 * descriptor's English `title`, so an Arabic reader was told which card failed in English. The
 * registry is mocked down to one entry whose component throws: the boundary's label only renders on
 * a crash, so a widget that renders cleanly cannot show this.
 */
vi.mock('../../src/components/dashboard/widgets', () => ({
  BUILT_IN_WIDGETS: [
    {
      id: 'stats',
      title: 'Stats',
      span: 'full',
      component: function Crashes(): never {
        throw new Error('boom')
      },
    },
  ],
}))

describe("a crashed widget is named in the reader's language", () => {
  it('is Arabic on an Arabic screen', () => {
    render(<WidgetBlock id="stats" data={data} />)
    const text = plain(document.body.textContent ?? '')
    expect(text).toContain(CATALOGS.ar['dash.widget.stats'])
    expect(text).not.toContain(CATALOGS.en['dash.widget.stats'])
  })

  it('is still English on an English screen', () => {
    state.locale = 'en'
    render(<WidgetBlock id="stats" data={data} />)
    expect(plain(document.body.textContent ?? '')).toContain(CATALOGS.en['dash.widget.stats'])
  })
})

/**
 * The continue card's second line: "how far in" comes from the lesson's own progress row
 * (`lesson_progress.time_spent_sec`), which the dashboard selects and `OpenLoop` carries (#3912).
 * Nothing here invents a number: a lesson with no recorded time keeps the older line, and the
 * minutes are written by the translator, in the reader's digits.
 */
describe('the continue card says how far in the lesson is', () => {
  const loopWith = (timeSpentSec: number): DashboardData => ({
    ...data,
    openLoops: [
      {
        kind: 'lesson',
        href: '/courses/lesson?id=7',
        title: 'Eigenvalues',
        context: 'Linear algebra',
        at: '2026-12-01T00:00:00.000Z',
        timeSpentSec,
      },
    ],
  })

  it('writes the recorded minutes in English', () => {
    const cp = makeDashCopy('en', 'latn')
    const facts = actionFacts('action-continue', loopWith(725), cp)
    expect(facts?.meta).toBe(cp.t('dash.action.continue.metaMinutes', { count: 12 }))
    expect(facts?.meta).toContain('12')
    expect(facts?.meta).not.toBe(CATALOGS.en['dash.action.continue.meta'])
  })

  it('writes them in the Arabic sentence and digits on an Arabic screen', () => {
    const cp = makeDashCopy('ar', 'arab')
    const facts = actionFacts('action-continue', loopWith(725), cp)
    expect(facts?.meta).toBe(cp.t('dash.action.continue.metaMinutes', { count: 12 }))
    expect(facts?.meta).toMatch(/١٢|12/)
    expect(facts?.meta).not.toBe(CATALOGS.ar['dash.action.continue.meta'])
  })

  it('keeps the older line when the progress row has no recorded time', () => {
    const cp = makeDashCopy('en', 'latn')
    expect(actionFacts('action-continue', loopWith(0), cp)?.meta).toBe(
      CATALOGS.en['dash.action.continue.meta'],
    )
    // Under half a minute there is no honest number of minutes to print.
    expect(actionFacts('action-continue', loopWith(20), cp)?.meta).toBe(
      CATALOGS.en['dash.action.continue.meta'],
    )
  })
})
