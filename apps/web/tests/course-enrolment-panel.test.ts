/** Server render and helpers for the enrolment panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CourseEnrolmentPanel,
  CourseList,
  availabilityKey,
  enrolmentErrorKey,
  stateKey,
} from '../src/components/CourseEnrolmentPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')

describe('enrolmentErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(enrolmentErrorKey('not_published')).toBe('l9.enrol.err.notPublished')
    expect(enrolmentErrorKey('invite_required')).toBe('l9.enrol.err.invite')
    expect(enrolmentErrorKey('already_enrolled')).toBe('l9.enrol.err.already')
    expect(enrolmentErrorKey(undefined)).toBe('l9.enrol.err.generic')
  })
})

describe('the rule is stated before the action', () => {
  it('names each availability and each state', () => {
    expect(availabilityKey({ kind: 'open' })).toBe('l9.enrol.open')
    expect(availabilityKey({ kind: 'by_invite' })).toBe('l9.enrol.byInvite')
    expect(availabilityKey({ kind: 'by_approval' })).toBe('l9.enrol.byApproval')
    expect(availabilityKey({ kind: 'closed', reason: 'not_published' })).toBe('l9.enrol.draft')
    expect(availabilityKey({ kind: 'closed', reason: 'archived' })).toBe('l9.enrol.archived')
    expect(stateKey('requested')).toBe('l9.enrol.stateRequested')
    expect(stateKey('left')).toBe('l9.enrol.stateLeft')
  })
})

describe('CourseList', () => {
  it('shows a real empty state and each course with its state', () => {
    expect(html(React.createElement(CourseList, { courses: [], t }))).toContain(
      t.t('l9.enrol.empty'),
    )
    const list = html(
      React.createElement(CourseList, {
        courses: [
          {
            courseId: 1,
            title: 'Algebra',
            state: 'active',
            lastActivityAt: 0,
            progressReadable: true,
          },
          {
            courseId: 2,
            title: 'Biology',
            state: 'left',
            lastActivityAt: 0,
            progressReadable: false,
          },
        ],
        t,
      }),
    )
    expect(list).toContain('Algebra')
    expect(list).toContain(t.t('l9.enrol.stateLeft'))
    expect(list).toContain(t.t('l9.enrol.gone'))
  })
})

describe('CourseEnrolmentPanel', () => {
  it('shows a loading state first, and mirrors in Arabic', () => {
    const en = html(React.createElement(CourseEnrolmentPanel, { courseId: 4 }))
    expect(en).toContain(t.t('l9.enrol.loading'))
    expect(en).toContain(t.t('l9.enrol.intro'))
    const ar = html(React.createElement(CourseEnrolmentPanel, { courseId: 4, locale: 'ar' }))
    expect(ar).toContain('dir="rtl"')
    expect(ar).toContain(createTranslator('ar').t('l9.enrol.loading'))
  })
})
