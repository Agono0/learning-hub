/**
 * The learner's notes panel and the author's unit view (spec 20.22 LMS-216, LMS-221, LMS-222), server
 * rendered in both languages: the high flag names a check and not a change, the figure floor is
 * shown, the queue's empty state is real, and the lane carries every key both screens call with all
 * six Arabic plural forms.
 */
import React from 'react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/lms-feedback'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/lms-feedback.ar'
import { buildFeedbackInsight } from '@learning-hub/core/courses/feedback-insight'
import { findRatingFields } from '@learning-hub/core/courses/feedback-guards'
import { FeedbackInsightPanel } from '../src/components/FeedbackInsightPanel'
import { LearnerFeedbackPanel } from '../src/components/LearnerFeedbackPanel'
import { UnitFeedbackAction } from '../src/components/UnitFeedbackAction'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const DAY = 86_400_000
const NOW = 100 * DAY
const note = (unitId: string, i: number) => ({
  id: `n${unitId}${i}`,
  unitId,
  edition: 'e',
  learnerId: `l${i}`,
  kind: 'unclear' as const,
  body: 'x',
  state: 'sent' as const,
  at: NOW - DAY,
})
const insight = {
  ...buildFeedbackInsight({
    unitIds: ['u1', 'u2', 'u3'],
    notes: [...[1, 2, 3, 4].map((i) => note('u1', i)), note('u2', 1), note('u3', 1)],
    items: {
      u1: [
        { itemId: 'q7', attempts: 9, wrong: 5 },
        { itemId: 'q8', attempts: 20, wrong: 5 },
      ],
    },
    windowDays: 90,
    now: NOW,
  }),
  itemsConnected: true,
}

describe('FeedbackInsightPanel', () => {
  it('marks the high unit with a check, shows the floor, and states the window', () => {
    const out = html(
      React.createElement(FeedbackInsightPanel, { insight, authorId: 'a', locale: 'en' }),
    )
    expect(out).toContain('More notes than your median unit (1)')
    expect(out).toContain('You could check the wording')
    expect(out).toContain('Item q7: not enough data (9 of 10 attempts)')
    expect(out).toContain('Item q8: 25% marked wrong over 20 attempts')
    expect(out).toContain('Notes from the last 90 days')
    // u2 and u3 sit at the median, so only one unit carries the flag.
    expect(out.match(/More notes than your median unit/g)).toHaveLength(1)
  })
  it('names a check and never a change, and carries no star, score or rank', () => {
    const out = html(
      React.createElement(FeedbackInsightPanel, { insight, authorId: 'a', locale: 'en' }),
    )
    expect(out).not.toMatch(/should (rewrite|delete|remove|replace)|★|rating|stars?\b/i)
    expect(findRatingFields(insight)).toEqual([])
  })
  it('says when item attempts are not connected instead of showing a figure', () => {
    const out = html(
      React.createElement(FeedbackInsightPanel, {
        insight: {
          ...insight,
          itemsConnected: false,
          units: insight.units.map((u) => ({ ...u, items: [] })),
        },
        authorId: 'a',
        locale: 'en',
      }),
    )
    expect(out).toContain('This course pins no question bank')
    expect(out).not.toContain('marked wrong over')
  })
  it('renders in Arabic, right to left, with the Arabic words', () => {
    const out = html(
      React.createElement(FeedbackInsightPanel, { insight, authorId: 'a', locale: 'ar' }),
    )
    expect(out).toContain('dir="rtl"')
    expect(out).toContain(ar['lmsfb.insight.title'])
    expect(out).toContain('يمكنك مراجعة صياغة الشرح')
  })
  it('shows an empty state when there are no notes in the window', () => {
    const empty = { ...insight, units: insight.units.map((u) => ({ ...u, noteCount: 0 })) }
    expect(
      html(
        React.createElement(FeedbackInsightPanel, { insight: empty, authorId: 'a', locale: 'en' }),
      ),
    ).toContain(en['lmsfb.insight.empty'])
  })
})

describe('LearnerFeedbackPanel', () => {
  it('renders the form, an honest empty queue and no rating control', () => {
    const out = html(React.createElement(LearnerFeedbackPanel, { locale: 'en' }))
    expect(out).toContain(en['lmsfb.title'])
    expect(out).toContain('Nothing is waiting')
    expect(out).toContain(en['lmsfb.kind.unclear'])
    expect(out).toContain(en['lmsfb.kind.error'])
    expect(out).toContain(en['lmsfb.kind.suggestion'])
    expect(out).toContain('0 characters of 1000')
    expect(out).not.toMatch(/type="range"|stars?\b|★/i)
  })
  it('renders in Arabic and mirrors', () => {
    const out = html(React.createElement(LearnerFeedbackPanel, { locale: 'ar' }))
    expect(out).toContain('dir="rtl"')
    expect(out).toContain(ar['lmsfb.title'])
  })
})

describe('the lms-feedback lane', () => {
  const keys = Object.keys(en)
  it('has the same keys in both languages', () => {
    expect(Object.keys(ar).sort()).toEqual([...keys].sort())
  })
  it('gives every plural in Arabic all six forms', () => {
    for (const k of keys.filter((k) => en[k]!.includes(', plural,'))) {
      for (const form of ['zero', 'one', 'two', 'few', 'many', 'other']) {
        expect(ar[k], `${k} lacks ${form}`).toMatch(new RegExp(`\\b${form} \\{`))
      }
    }
  })
  it('covers every lmsfb key the two panels call', () => {
    const src = ['LearnerFeedbackPanel', 'FeedbackInsightPanel', 'UnitFeedbackAction']
      .map((f) => readFileSync(join(__dirname, `../src/components/${f}.tsx`), 'utf8'))
      .join('\n')
    const called = [...src.matchAll(/t\(\s*['`](lmsfb\.[a-zA-Z.\-]+)/g)].map((m) => m[1]!)
    expect(called.length).toBeGreaterThan(20)
    // A key built from a variable ends in a dot here: its members are checked by the kind and state lists.
    for (const key of called.filter((k) => /[a-zA-Z]$/.test(k))) expect(en[key], key).toBeDefined()
    for (const k of ['unclear', 'error', 'suggestion']) expect(en[`lmsfb.kind.${k}`]).toBeDefined()
    for (const k of ['pending', 'sent', 'read', 'withdrawn'])
      expect(en[`lmsfb.mine.state.${k}`]).toBeDefined()
    for (const k of ['empty', 'too-long', 'unknown-kind', 'bad-id', 'duplicate-id'])
      expect(en[`lmsfb.refused.${k}`]).toBeDefined()
    for (const k of ['wording', 'answer-key', 'example-or-order'])
      expect(en[`lmsfb.insight.check.${k}`]).toBeDefined()
  })
  it('counts characters with the plural form of the count in both languages', () => {
    const en1 = createTranslator('en').t('lmsfb.chars', { count: 1, max: 1000 })
    expect(en1).toBe('1 character of 1000')
    const ar2 = createTranslator('ar').t('lmsfb.chars', { count: 2, max: 1000 })
    expect(ar2).toContain('حرفان')
  })
})

describe('the exam item analysis beside the notes (LMS-052, LMS-222 rule 1)', () => {
  const withItems = {
    ...buildFeedbackInsight({
      unitIds: ['u1', 'u2', 'u3'],
      notes: [note('u1', 1)],
      items: {},
      examItems: [
        { itemId: 'q1', attempts: 12, wrong: 3 },
        { itemId: 'q2', attempts: 4, wrong: 1 },
      ],
      attemptsCounted: 12,
      attemptsOtherVersion: 3,
      windowDays: 90,
      now: NOW,
    }),
    itemsConnected: true,
  }

  it('shows the exam figures, the floor and the attempts left out for their version', () => {
    const out = html(
      React.createElement(FeedbackInsightPanel, { insight: withItems, authorId: 'a', locale: 'en' }),
    )
    expect(out).toContain(en['lmsfb.insight.items.title'])
    expect(out).toContain('Item q1: 25% marked wrong over 12 attempts')
    expect(out).toContain('Item q2: not enough data (4 of 10 attempts)')
    expect(out).toContain('3 attempts were graded against an earlier bank version')
    expect(out).not.toContain('This course pins no question bank')
  })

  it('states the median basis, including a median of zero', () => {
    const out = html(
      React.createElement(FeedbackInsightPanel, { insight: withItems, authorId: 'a', locale: 'en' }),
    )
    expect(out).toContain('Median taken over 3 units, 1 with at least one note')
    expect(out).toContain('Most of your units have no notes')
  })
})

describe('the Feedback action on a unit page (LMS-216)', () => {
  const action = (over: Record<string, unknown> = {}) =>
    React.createElement(UnitFeedbackAction, {
      courseId: 'c1',
      unitId: 'u1',
      locale: 'en',
      ...over,
    })

  it('offers the action, and the form carries the three kinds and the count', () => {
    const closed = html(action())
    expect(closed).toContain(en['lmsfb.unit.action'])
    expect(closed).not.toContain('characters of')
    const open = html(action({ startOpen: true }))
    expect(open).toContain(en['lmsfb.kind.unclear'])
    expect(open).toContain(en['lmsfb.kind.error'])
    expect(open).toContain(en['lmsfb.kind.suggestion'])
    expect(open).toContain('0 characters of 1000')
    // The unit is the page's, so the learner is never asked for a unit id here.
    expect(open).not.toContain(en['lmsfb.unit'])
    expect(open).not.toMatch(/type="range"|stars?\b|★/i)
  })

  it('renders in Arabic and mirrors', () => {
    const out = html(action({ startOpen: true, locale: 'ar' }))
    expect(out).toContain('dir="rtl"')
    expect(out).toContain(ar['lmsfb.unit.action'])
  })
})
