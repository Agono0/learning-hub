/**
 * The plan export card as markup (spec 19.8 PLN-170), English and Arabic: what it counts, what it
 * says when the file would be too large, and what the download carries. Server-rendered in the node
 * environment, the way this repo tests UI: no jsdom, no browser.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  PlanExportView,
  isPlanExportPreview,
  planExportHref,
  planExportStateOf,
  type PlanExportPreview,
} from '../src/components/planner/PlanExportCard'

// The copy these assertions look for comes from the catalog, so a copy change fails the test
// here instead of leaving it green about a sentence the card no longer says.
const { t: enCopy } = createTranslator('en')
const { t: arCopy } = createTranslator('ar')

const html = (el: React.ReactElement) =>
  renderToString(el)
    .replace(/<!-- -->/g, '')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')

const preview = (over: Partial<PlanExportPreview> = {}): PlanExportPreview => ({
  ok: true,
  from: '2026-12-07',
  to: '2027-12-07',
  zone: 'Africa/Cairo',
  cap: 5000,
  events: 3,
  skipped: { untimed: 0, invalid: 0, outOfRange: 0 },
  ...over,
})

const view = (
  p: PlanExportPreview,
  locale = 'en',
  dir: 'ltr' | 'rtl' = 'ltr',
  onRetry?: () => void,
) => {
  const { t } = createTranslator(locale)
  return html(
    React.createElement(PlanExportView, {
      state: { kind: 'ready', preview: p } as const,
      locale,
      t,
      dir,
      onRetry,
    }),
  )
}

describe('PlanExportCard', () => {
  it('counts the events and the range the file would carry', () => {
    const out = view(preview())
    expect(out).toContain(enCopy('pln.export.title'))
    expect(out).toContain('3 events')
    expect(out).toContain('Dec 7, 2026 to Dec 7, 2027')
  })

  it('uses the singular for one event', () => {
    expect(view(preview({ events: 1 }))).toContain('1 event<')
  })

  it('says the file holds titles and times only, and nothing else', () => {
    expect(view(preview())).toContain(
      enCopy('pln.export.privacy'),
    )
    expect(view(preview())).toContain(
      enCopy('pln.export.series'),
    )
  })

  it('offers the file for the range it counted, in the planning zone', () => {
    const out = view(preview())
    expect(out).toContain(`href="${planExportHref('Africa/Cairo', '2026-12-07', '2027-12-07')}"`)
    expect(out).toContain(enCopy('pln.export.download'))
  })

  it('counts the items it had to leave out', () => {
    const out = view(preview({ skipped: { untimed: 2, invalid: 0, outOfRange: 0 } }))
    expect(out).toContain('2 items have no time, so they are left out')
    expect(view(preview())).not.toContain('left out')
  })

  it('over the cap writes nothing, says how many there are and offers the range that fits', () => {
    const out = view(
      preview({
        events: undefined,
        skipped: undefined,
        overCap: true,
        total: 5001,
        suggestedRange: { from: '2026-12-07', to: '2031-03-04' },
      }),
    )
    expect(out).toContain(enCopy('pln.export.overCap', { count: 5001, cap: 5000 }))
    expect(out).toContain('Nothing was exported.')
    expect(out).toContain('Mar 4, 2031')
    expect(out).not.toContain('/api/planner/export.ics')
    expect(out).not.toContain(enCopy('pln.export.download'))
  })

  it('says so instead of offering an empty file', () => {
    const out = view(preview({ events: 0 }))
    expect(out).toContain(enCopy('pln.export.empty'))
    expect(out).not.toContain('/api/planner/export.ics')
  })

  it('speaks Arabic with the Arabic plural for two events', () => {
    const out = view(preview({ events: 2 }), 'ar', 'rtl')
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('حدثان')
    expect(out).toContain('الملف يحمل عناوين الحصص وأيامها وأوقاتها فقط.')
    expect(out).not.toContain('The file holds block titles')
  })

  it('renders the waiting and failed states with a way to retry', () => {
    const { t } = createTranslator('en')
    const loading = html(
      React.createElement(PlanExportView, {
        state: { kind: 'loading' } as const,
        locale: 'en',
        t,
      }),
    )
    expect(loading).toContain(enCopy('pln.export.loading'))
    const failed = html(
      React.createElement(PlanExportView, {
        state: { kind: 'error' } as const,
        locale: 'en',
        t,
        onRetry: () => {},
      }),
    )
    expect(failed).toContain(enCopy('pln.export.error'))
    expect(failed).toContain(enCopy('t7.room.retryNow'))
  })
})

// A read that answers without its range used to reach the body, where `day()` formatted an absent
// date and `Intl.DateTimeFormat.format` threw on the Invalid Date it made. The card cannot draw a
// preview it was not given, so the shape decides the state, before any of that is reached.
describe('a preview answer without its shape', () => {
  it('is a failed read, not a preview the card would format', () => {
    expect(planExportStateOf(false, {})).toEqual({ kind: 'error' })
    expect(planExportStateOf(false, { from: '2026-12-07' })).toEqual({ kind: 'error' })
    expect(isPlanExportPreview(null)).toBe(false)
    expect(isPlanExportPreview({ from: '2026-12-07', to: '2027-12-07' })).toBe(false)
    expect(isPlanExportPreview(preview())).toBe(true)
  })

  it('keeps loading for a read that has not answered and ready for one that has', () => {
    expect(planExportStateOf(false, undefined)).toEqual({ kind: 'loading' })
    expect(planExportStateOf(true, preview())).toEqual({ kind: 'error' })
    expect(planExportStateOf(false, preview())).toEqual({ kind: 'ready', preview: preview() })
  })
})
