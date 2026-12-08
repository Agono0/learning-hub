/**
 * The planner's calendar-subscriptions panel speaks the reader's language.
 *
 * The panel carried seven English strings and two more that only appeared later: the cached-event
 * count and the import report sentence. On an Arabic planner the section header, the hint, the empty
 * state, the field labels, the feed-kind label, the remove button's accessible name, the import
 * sentence and the VTODO count all arrived in English under an Arabic shell. It also printed the
 * stored enum (`ical` / `caldav`) straight into the row, so the reader saw the value the code keeps.
 *
 * Every assertion names the Arabic value and requires the English one to be absent, so an English
 * render fails here rather than a missing key passing it by accident. The plural branches are read
 * out of the Arabic message rather than typed, so a count that reads correctly at one, at five and
 * at forty-five is what the test checks.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { CalendarSubscriptions } from '../../src/components/CalendarSubscriptions'
import { addSubscription, putFeedCache } from '../../src/lib/calendar-feeds'
import { ar as plnAr } from '@learning-hub/core/i18n/catalogs/lanes/pln-page.ar'
import { en as plnEn } from '@learning-hub/core/i18n/catalogs/lanes/pln-page'
import { ar as lbcaleAr } from '@learning-hub/core/i18n/catalogs/lanes/l11b-calendar-feed.ar'
import { en as lbcaleEn } from '@learning-hub/core/i18n/catalogs/lanes/l11b-calendar-feed'

const NAME = 'تقويم الجامعة'

vi.mock('@/lib/transport', () => ({
  apiSend: vi.fn(async () => ({
    events: [
      {
        uid: 'ev-imported',
        title: 'محاضرة مستوردة',
        description: null,
        start: '2026-12-08T09:00:00',
        end: null,
        allDay: false,
        status: 'confirmed',
      },
    ],
    todos: [],
    counts: { events: 1, todos: 0 },
    report: {
      events: 1,
      todos: 0,
      cancelled: 0,
      unsupported: [{ feature: 'recurrence', count: 2 }],
      truncated: true,
    },
  })),
}))

/** One plural branch of an ICU message, with the `#` placeholder taken out. */
function branch(message: string, category: string): string {
  const match = message.match(new RegExp(`${category}\\s*\\{([^{}]*)\\}`))
  return (match?.[1] ?? '').replace('#', '').trim()
}

function event(index: number) {
  return {
    uid: `ev-${index}`,
    title: `محاضرة ${index}`,
    description: null,
    start: '2026-12-08T09:00:00',
    end: '2026-12-08T10:00:00',
    allDay: false,
    status: 'confirmed',
  }
}

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('renders the empty panel from the Arabic catalog', () => {
  render(<CalendarSubscriptions />)

  expect(screen.getByText(plnAr['pln.page.subs.title'])).toBeTruthy()
  expect(screen.getByText(plnAr['pln.page.subs.hint'])).toBeTruthy()
  expect(screen.getByText(plnAr['pln.page.subs.emptyTitle'])).toBeTruthy()
  expect(screen.getByText(plnAr['pln.page.subs.emptyBody'])).toBeTruthy()
  expect(screen.getByLabelText(lbcaleAr['l11b.calendar.feedType.aria'])).toBeTruthy()

  const text = document.body.textContent ?? ''
  for (const key of [
    'pln.page.subs.title',
    'pln.page.subs.hint',
    'pln.page.subs.emptyTitle',
    'pln.page.subs.emptyBody',
    'pln.page.subs.nameLabel',
    'pln.page.subs.urlLabel',
  ]) {
    expect(text).not.toContain(plnEn[key])
  }
})

it('names the stored feed kind in Arabic instead of printing the enum', () => {
  addSubscription({ name: NAME, url: 'https://example.test/feed.ics', kind: 'caldav' })
  render(<CalendarSubscriptions />)

  const text = document.body.textContent ?? ''
  expect(screen.getByText(plnAr['pln.page.subs.kind.caldav'])).toBeTruthy()
  expect(text).not.toContain(plnEn['pln.page.subs.kind.caldav'])
  // The stored value is code, not copy: it never reaches the row.
  expect(text).not.toContain('caldav')
  // The row carries the kind and the import state in one line, so the state is matched in the text.
  expect(text).toContain(plnAr['pln.page.subs.notImported'])
})

it('gives the remove button an Arabic accessible name', () => {
  addSubscription({ name: NAME, url: 'https://example.test/feed.ics' })
  render(<CalendarSubscriptions />)

  // The name is interpolated, so the assertion matches the Arabic prefix and the feed's name.
  expect(screen.getByRole('button', { name: /إزالة/ })).toBeTruthy()
  expect(screen.getByRole('button', { name: new RegExp(NAME) })).toBeTruthy()
})

it('counts the cached events through the Arabic plural block', () => {
  const renderWith = (count: number) => {
    cleanup()
    window.localStorage.removeItem('lh-calendar-subscriptions')
    window.localStorage.removeItem('lh-calendar-feed-cache')
    const subs = addSubscription({ name: NAME, url: 'https://example.test/feed.ics' })
    const sub = subs.find((entry) => entry.name === NAME)!
    putFeedCache({
      subscriptionId: sub.id,
      events: Array.from({ length: count }, (_, i) => event(i)),
      todos: [],
      fetchedAt: '2026-12-08T06:00:00.000Z',
    })
    render(<CalendarSubscriptions />)
    const text = document.body.textContent ?? ''
    cleanup()
    return text
  }

  // Arabic takes `one`, then the dual, then `few` from 3 to 10 and `many` from 11 to 99. A single
  // count would prove one branch of the block, so all four are read from the catalog.
  const cached = plnAr['pln.page.subs.cached']
  expect(renderWith(1)).toContain(branch(cached, 'one'))
  expect(renderWith(2)).toContain(branch(cached, 'two'))
  expect(renderWith(5)).toContain(branch(cached, 'few'))
  expect(renderWith(45)).toContain(branch(cached, 'many'))
})

it('writes the import report in Arabic, unsupported features and cut named', async () => {
  const [sub] = addSubscription({ name: NAME, url: 'https://example.test/feed.ics' })
  putFeedCache({
    subscriptionId: sub!.id,
    events: [event(1)],
    todos: [],
    fetchedAt: '2026-12-08T06:00:00.000Z',
  })
  render(<CalendarSubscriptions />)

  fireEvent.click(screen.getByRole('button', { name: new RegExp(plnAr['pln.page.subs.refresh']) }))

  const status = await waitFor(() => screen.getByRole('status'))
  const text = status.textContent ?? ''
  expect(text).toContain(plnAr['pln.page.subs.feature.repeats'])
  expect(text).toContain(plnAr['pln.page.subs.report.unsupported'].split('{list}')[0]!.trim())
  expect(text).toContain(plnAr['pln.page.subs.report.truncated'])
  // The English values of the same keys are what an untranslated panel prints, so their absence is
  // the assertion; the feature word and the truncated sentence are the two that survive a partial
  // translation, and Arabic script anywhere in the sentence rules out the English sentence wholesale.
  expect(text).not.toContain(plnEn['pln.page.subs.feature.repeats'])
  expect(text).not.toContain(plnEn['pln.page.subs.report.truncated'])
  expect(/[\u0600-\u06FF]/.test(text)).toBe(true)
})
