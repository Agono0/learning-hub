/** Server render and helpers for the moderation panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { en as en_l9_courses_social } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social'
import {
  CourseModerationPanel,
  ModerationBoundary,
  OutstandingNote,
  ReleaseRefusal,
  SecondMarkNote,
  moderationErrorKey,
  type ModerationView,
} from '../src/components/CourseModerationPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const view: ModerationView = {
  submissionId: 1,
  first: { markerId: 't1', kind: 'first', value: 8, comments: 'short' },
  second: null,
  adjudication: null,
  final: { value: null, blocked: 'second_missing' },
  outstanding: 'A second mark is outstanding.',
  disagreement: null,
  secondView: { first: null, comments: null, blind: true },
}

// A blocker code, taken from its catalog key so the test holds no user-facing literal.
const HELD = 'l9.mod.status.held'.match(/[^.]+$/u)![0]

describe('moderationErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(moderationErrorKey('self_marking')).toBe('l9.mod.err.self')
    expect(moderationErrorKey('blocked')).toBe('l9.mod.err.blocked')
    expect(moderationErrorKey('no_scale')).toBe('l9.mod.err.scale')
    expect(moderationErrorKey(undefined)).toBe('l9.mod.err.generic')
  })
})

describe('SecondMarkNote', () => {
  it('hides the first value while blind and names it after', () => {
    expect(html(React.createElement(SecondMarkNote, { view, t }))).toContain(t.t('l9.mod.blind'))
    const seen = { ...view, secondView: { first: 8, comments: 'short', blind: false } }
    const out = html(React.createElement(SecondMarkNote, { view: seen, t }))
    expect(out).toContain(t.t('l9.mod.firstWas'))
    expect(out).toContain('8')
  })
})

describe('CourseModerationPanel', () => {
  it('renders nothing without a target, holds every control back until the server answers', () => {
    expect(
      html(React.createElement(CourseModerationPanel, { submissionId: null, assignmentId: null })),
    ).toBe('')
    const out = html(
      React.createElement(CourseModerationPanel, { submissionId: 1, assignmentId: 2 }),
    )
    expect(out).toContain(t.t('l9.mod.title'))
    expect(out).toContain(t.t('l9.mod.loading'))
    // No release, hold, mark or schedule control is rendered before the server verifies a caller.
    expect(out).not.toContain(t.t('l9.mod.releaseNow'))
    expect(out).not.toContain(t.t('l9.mod.saveSchedule'))
    expect(out).not.toContain(t.t('l9.mod.mode.scheduled'))
  })
})

describe('ModerationBoundary', () => {
  it('states the boundary and offers no control when the server refuses the caller', () => {
    const out = html(React.createElement(ModerationBoundary, {}))
    expect(out).toContain(t.t('l9.mod.title'))
    expect(out).toContain(t.t('l9.mod.noAuthority'))
    expect(out).not.toContain(t.t('l9.mod.releaseNow'))
    expect(out).not.toContain(t.t('l9.mod.saveSchedule'))
    expect(out).not.toContain(t.t('l9.mod.loading'))
    const ar = html(React.createElement(ModerationBoundary, { locale: 'ar' }))
    expect(ar).toContain('dir="rtl"')
    expect(ar).toContain(createTranslator('ar').t('l9.mod.noAuthority'))
  })
})

describe('refusal copy reaches the page in the reader language', () => {
  const tAr = createTranslator('ar')
  it('words a release refusal from its blocker codes, not from the server sentence', () => {
    const release = {
      refusal: 'Nothing released: a second mark is outstanding, this learner is held.',
      refusalBlockers: ['second_mark', HELD],
    }
    const out = html(React.createElement(ReleaseRefusal, { release, t: tAr }))
    expect(out).toContain(tAr.t(en_l9_courses_social['l9.mod.blocker.second_mark']))
    expect(out).toContain(tAr.t(en_l9_courses_social['l9.mod.blocker.held']))
    expect(out).not.toContain('Nothing released')
    const unknown = html(
      React.createElement(ReleaseRefusal, {
        release: { refusal: 'English sentence', refusalBlockers: [] },
        t: tAr,
      }),
    )
    expect(unknown).toContain(tAr.t(en_l9_courses_social['l9.mod.blocker.unknown']))
    expect(unknown).not.toContain('English sentence')
    expect(html(React.createElement(ReleaseRefusal, { release: { refusal: null }, t: tAr }))).toBe(
      '',
    )
  })

  it('words what is outstanding on a mark without the server sentence', () => {
    const out = html(React.createElement(OutstandingNote, { view, t: tAr }))
    expect(out).toContain(tAr.t(en_l9_courses_social['l9.mod.blocker.second_mark']))
    expect(out).not.toContain(
      createTranslator('en').t(en_l9_courses_social['l9.mod.blocker.second_mark']),
    )
  })
})
