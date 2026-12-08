/** Server render for the dependency panels (LMS-211, LMS-212). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  DeckReachPanel,
  TrackOrderPanel,
  type DeckReachView,
  type TrackOrderView,
} from '../src/components/CourseDependencyPanels'
const en = createTranslator('en').t

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const ar = createTranslator('ar')

const reach: DeckReachView = {
  deckId: 7,
  shared: true,
  totalLearners: 17,
  languageKey: 'l9.lang.deckMixed',
  courses: [
    { courseId: '1', title: 'Arabic One', language: 'ar', learnerCount: 12 },
    { courseId: '2', title: 'English One', language: 'en', learnerCount: 5 },
  ],
}

const view: TrackOrderView = {
  trackId: 3,
  title: 'Foundations',
  members: [
    { courseId: 'b', title: 'Basics', position: 0 },
    { courseId: 'a', title: 'Advanced', position: 1 },
  ],
  learnerOrder: [
    { courseId: 'a', title: 'Advanced', position: 1 },
    { courseId: 'b', title: 'Basics', position: 0 },
  ],
  mismatches: [
    {
      courseId: 'b',
      courseTitle: 'Basics',
      requiresCourseId: 'a',
      requiresTitle: 'Advanced',
      message:
        '"Basics" comes before "Advanced", which it requires. Learners see "Advanced" first.',
    },
  ],
}

describe('DeckReachPanel', () => {
  it('names every course that uses the deck and the learners behind each', () => {
    const out = html(React.createElement(DeckReachPanel, { reach, t }))
    expect(out).toContain('Arabic One')
    expect(out).toContain('English One')
    expect(out).toContain('Learners reached')
    expect(out).toContain('17')
    expect(out).toContain(en('l9.lang.deckMixed'))
  })

  it('says plainly when one course uses the deck and lists nothing else', () => {
    const out = html(
      React.createElement(DeckReachPanel, {
        reach: {
          deckId: 7,
          shared: false,
          totalLearners: 0,
          languageKey: 'l9.lang.deckNone',
          courses: [],
        },
        t,
      }),
    )
    expect(out).toContain('One course uses this deck.')
    expect(out).toContain('No course uses this deck yet.')
  })

  it('mirrors in Arabic', () => {
    const out = html(React.createElement(DeckReachPanel, { reach, t: ar }))
    expect(out).toContain('dir="rtl"')
  })
})

describe('TrackOrderPanel', () => {
  it('states the mismatch and shows the prerequisite first', () => {
    const out = html(React.createElement(TrackOrderPanel, { view, t }))
    const mismatch = out.slice(
      out.indexOf('track-order-mismatches'),
      out.indexOf('track-order-list'),
    )
    expect(mismatch).toContain('Learners reach it first.')
    // Both titles, inside the mismatch block only. The tail of the sentence is intact whether or
    // not the placeholders were substituted, so the titles are what prove the substitution; the
    // learner-order list below carries the same two names, which is why the slice stops there.
    expect(mismatch).toContain('Basics')
    expect(mismatch).toContain('Advanced')
    const list = out.slice(out.indexOf('track-order-list'))
    expect(list.indexOf('Advanced')).toBeLessThan(list.indexOf('Basics'))
  })

  it('says the order is clear when nothing contradicts it', () => {
    const out = html(React.createElement(TrackOrderPanel, { view: { ...view, mismatches: [] }, t }))
    expect(out).toContain('The order matches every prerequisite.')
  })

  it('mirrors in Arabic', () => {
    const out = html(React.createElement(TrackOrderPanel, { view, t: ar }))
    expect(out).toContain('dir="rtl"')
  })
})
