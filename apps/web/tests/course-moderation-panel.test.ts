/** Server render and helpers for the moderation panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CourseModerationPanel,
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
  it('renders nothing without a target, and mirrors in Arabic', () => {
    expect(
      html(React.createElement(CourseModerationPanel, { submissionId: null, assignmentId: null })),
    ).toBe('')
    const en = html(
      React.createElement(CourseModerationPanel, { submissionId: 1, assignmentId: 2 }),
    )
    expect(en).toContain(t.t('l9.mod.loading'))
    expect(en).toContain(t.t('l9.mod.intro'))
    const ar = html(
      React.createElement(CourseModerationPanel, {
        submissionId: 1,
        assignmentId: 2,
        locale: 'ar',
      }),
    )
    expect(ar).toContain('dir="rtl"')
  })
})
