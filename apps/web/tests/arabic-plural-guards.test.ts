/**
 * Arabic regression guards for messages that are ICU plurals in Arabic and plain strings in
 * English.
 *
 * None of these components is known to crash today: each hands its plural selector a number, and
 * `scripts/plural-args-baseline.json` still lists them only because the static gate cannot prove
 * that from the source. The guard exists for the day someone rewrites one of these messages as a
 * plural block - or changes the call site back to a pre-formatted string - and the only test that
 * would notice is an Arabic one. English renders never enter the plural block at all.
 *
 * A green here is not evidence that the surface is safe. It is evidence that the surface has not
 * silently become unsafe.
 */
import React from 'react'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { createAppTranslator } from '../src/lib/app-translator'
import type { WrapUpSummary } from '@learning-hub/core'
import { DayBlockList, type DayBlock } from '../src/components/planner/DayBlockList'
import { WrapUpPanel } from '../src/components/focus/SessionOverlays'
import { renderInLocale } from './support/render-in-locale'

const ar = createTranslator('ar')

/**
 * The translator the component actually reads. `createTranslator('ar')` leaves numbers as Latin
 * digits; the app factory resolves the reader's numerals preference the way every other formatter
 * does, which for an Arabic reader with no preference is Arabic-Indic. An expectation built with
 * the bare translator therefore compares a formatted render against an unformatted string, and the
 * two differ in the digits while agreeing on the plural.
 */
// The preference is explicit, because the digits of a message's numbers come from it now: with no
// preference the translator writes plain digits on both paths, so a reader who chose Arabic-Indic has
// to say so here rather than relying on which function formatted the value.
const arReader = createAppTranslator('ar', 'arab')

// Server rendering escapes the characters a person reads as characters; decode the three this copy uses.
const plain = (markup: string) =>
  markup
    .replace(/<!-- -->/g, '')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')

const block = (id: string, startMinute: number, endMinute: number): DayBlock => ({
  id,
  label: null,
  startMinute,
  endMinute,
  startsAt: '2026-12-05T09:00:00.000Z',
  endsAt: '2026-12-05T09:30:00.000Z',
})

const wrapUp = (over: Partial<WrapUpSummary> = {}): WrapUpSummary => ({
  focusedSeconds: 25 * 60,
  breakSeconds: 5 * 60,
  breaks: 1,
  plannedMinutes: 30,
  todayTotalSeconds: 25 * 60,
  shortVersion: false,
  ...over,
})

it('renders the guild XP plural with its number, and loses the number when handed a string', () => {
  // /online passed formatNumber(...) here - a string into a plural block (check:plural-calls,
  // online/page.tsx:1717). The Arabic line is a plural and the English one is not, so an English
  // render says nothing about this: the block resolves `other` and the number is simply absent from
  // the sentence the reader sees. The number goes in and the translator writes it.
  expect(ar.t('rooms.guild.memberXp', { xp: 1234 })).toContain('1234')
  expect(ar.t('rooms.guild.memberXp', { xp: 1234 })).toContain('نقطة خبرة')
  expect(ar.t('rooms.guild.memberXp', { xp: '1,234' })).not.toMatch(/\d/)
})

describe('Arabic plural guards', () => {
  it('renders the planner block count in Arabic, where that message is a plural', () => {
    const out = plain(
      renderInLocale(
        'ar',
        React.createElement(DayBlockList, {
          blocks: [block('a', 540, 570), block('b', 600, 630)],
          events: [],
          visibleCalendars: [],
          today: '2026-12-05',
        }),
      ),
    )
    expect(out).toContain(arReader.t('planner.day.blocksCount', { count: 2, minutes: 60 }))
    // The category, not only the digits: a regression to `few` or `other` changes the word, and a
    // digit-only comparison would still fail but for a reason nobody reads.
    expect(out).toContain('كتلتان')
  })

  it('renders the wrap-up minutes in Arabic, where that message is a plural', () => {
    const out = plain(
      renderInLocale(
        'ar',
        React.createElement(WrapUpPanel, {
          wrapUp: wrapUp(),
          locale: 'ar',
          onSaveNote: () => {},
          onStartBreak: () => {},
          onStartAnother: () => {},
          onClose: () => {},
        }),
      ),
    )
    expect(out).toContain(arReader.t('focus.wrapup.minutesValue', { n: 25 }))
    expect(out).toContain('٢٥')
  })

  it('renders the same plural when the reader chose Latin digits', () => {
    // The guard must not be pinned to one numbering system: the expectation is derived from the
    // same preference the component reads, so both sides move together.
    const out = plain(
      renderInLocale(
        'ar',
        React.createElement(DayBlockList, {
          blocks: [block('a', 540, 570), block('b', 600, 630)],
          events: [],
          visibleCalendars: [],
          today: '2026-12-05',
        }),
        { numerals: 'latn' },
      ),
    )
    expect(out).toContain(createAppTranslator('ar', 'latn').t('planner.day.blocksCount', { count: 2, minutes: 60 }))
    expect(out).toContain('كتلتان')
  })
})
