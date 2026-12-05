/**
 * Every state of a shared course link (LMS-147). The route answers `not_found` for a withdrawn link and
 * for a link that never existed alike, so the screen may not claim which happened; a refused enrolment
 * may not replace the course with a withdrawn link either.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  initialState,
  stateForReadError,
} from '../src/components/community/shared-course-screen'
import { SharedCourseScreen } from '../src/components/community/SharedCourseScreen'
import type {
  SharedCourseAccess,
  SharedCoursePreview,
} from '../src/components/community/SharedCoursePanel'

const t = createTranslator('en')

const preview: SharedCoursePreview = {
  title: 'Fractions, slowly',
  subtitle: 'Halves first',
  description: 'A short course.',
  level: 'beginner',
  language: 'en',
  estHours: 4,
  units: [{ title: 'Halves', lessonCount: 3 }],
}

const access: SharedCourseAccess = {
  canReadPreview: true,
  canEnrol: true,
  needsInvite: false,
  needsAccount: false,
}

const render = (props: Partial<React.ComponentProps<typeof SharedCourseScreen>> = {}) =>
  renderToStaticMarkup(
    React.createElement(SharedCourseScreen, {
      state: 'ready',
      preview,
      access,
      busy: false,
      enrolled: false,
      enrolFailed: false,
      onEnrol: () => {},
      onRetry: () => {},
      t,
      ...props,
    }),
  )

describe('shared link state', () => {
  it('answers a link with no token without a request', () => {
    expect(initialState('')).toBe('incomplete')
    expect(initialState(null)).toBe('incomplete')
    expect(initialState(undefined)).toBe('incomplete')
    expect(initialState('tok-1')).toBe('loading')
  })

  it('tells the three answers of the read apart', () => {
    expect(stateForReadError({ code: 'invite_required' })).toBe('invite')
    expect(stateForReadError({ code: 'not_found' })).toBe('notfound')
    expect(stateForReadError(new Error('network down'))).toBe('failed')
    expect(stateForReadError(null)).toBe('failed')
  })
})

describe('shared course screen', () => {
  it('shows the course and its one action when the link opens', () => {
    const html = render()
    expect(html).toContain('Fractions, slowly')
    expect(html).toContain('Start this course')
  })

  it('reserves the shape of the page while it loads instead of a blank', () => {
    const html = render({ state: 'loading', preview: null, access: null })
    expect(html).toContain('animate-pulse')
    expect(html).toContain('Loading the course')
  })

  it('says the link is incomplete when no token arrived, and offers the courses list', () => {
    const html = render({ state: 'incomplete', preview: null, access: null })
    expect(html).toContain('That link does not open anything.')
    expect(html).toContain('arrived without its token')
    expect(html).toContain('href="/courses"')
  })

  it('does not claim a link was withdrawn when the server only said not found', () => {
    const html = render({ state: 'notfound', preview: null, access: null })
    expect(html).toContain('may have been withdrawn, or it may never have existed')
    expect(html).not.toContain('This link has been withdrawn')
    expect(html).toContain('your course is still yours')
  })

  it('names the invite as the thing the link needs', () => {
    const html = render({ state: 'invite', preview: null, access: null })
    expect(html).toContain('This link needs an invite')
    expect(html).toContain('href="/courses"')
  })

  it('offers a retry when the read failed for a reason that is not the link', () => {
    const html = render({ state: 'failed', preview: null, access: null })
    expect(html).toContain('The link could not be read')
    expect(html).toContain('Try again')
  })

  it('keeps the course on screen when the enrolment is refused', () => {
    const html = render({ enrolFailed: true })
    expect(html).toContain('Fractions, slowly')
    expect(html).toContain('The course did not start')
    expect(html).not.toContain('does not open anything')
  })

  it('says where the course went once the enrolment lands', () => {
    const html = render({ enrolled: true })
    expect(html).toContain('You are enrolled')
  })
})
