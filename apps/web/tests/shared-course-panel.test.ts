/**
 * The shared course panel (LMS-147): the preview the catalogue would show, and exactly one action line:
 * enrol, an account needed, or an invite needed.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  SharedCoursePanel,
  type SharedCourseAccess,
  type SharedCoursePreview,
} from '../src/components/community/SharedCoursePanel'

const t = createTranslator('en')
const noop = () => {}

const preview: SharedCoursePreview = {
  title: 'Fractions, slowly',
  subtitle: 'Halves first',
  description: 'A short course.',
  level: 'beginner',
  language: 'en',
  estHours: 4,
  units: [{ title: 'Halves', lessonCount: 3 }],
}

const access = (over: Partial<SharedCourseAccess> = {}): SharedCourseAccess => ({
  canReadPreview: true,
  canEnrol: true,
  needsInvite: false,
  needsAccount: false,
  ...over,
})

const render = (props: Partial<React.ComponentProps<typeof SharedCoursePanel>> = {}) =>
  renderToStaticMarkup(
    React.createElement(SharedCoursePanel, {
      preview,
      access: access(),
      busy: false,
      enrolled: false,
      onEnrol: noop,
      t,
      ...props,
    }),
  )

describe('shared course panel', () => {
  it('shows the course and what is in it', () => {
    const html = render()
    expect(html).toContain('Fractions, slowly')
    expect(html).toContain('Halves first')
    expect(html).toContain('Beginner · English · 4 hours')
    // Content text carries its own direction; the separator and the count are one unbreakable run.
    expect(html).toContain('<span dir="auto">Halves</span>')
    expect(html).toContain(' · 3 lessons</span>')
  })

  it('offers enrol when the visitor can enrol', () => {
    expect(render()).toContain(t.t('l9.shared.enrol'))
  })

  it('asks for an account instead of offering an enrol that would be refused', () => {
    const html = render({ access: access({ canEnrol: false, needsAccount: true }) })
    expect(html).not.toContain(t.t('l9.shared.enrol'))
    expect(html).toContain('Sign in to start this course')
  })

  it('says an invite is needed for an invite-only link', () => {
    const html = render({
      access: access({ canReadPreview: false, canEnrol: false, needsInvite: true }),
    })
    expect(html).toContain('This link needs an invite')
  })

  it('says the enrolment landed once it has', () => {
    const html = render({ enrolled: true })
    expect(html).toContain('You are enrolled')
    expect(html).not.toContain(t.t('l9.shared.enrol'))
  })

  it('leaves out the parts a course does not state', () => {
    const html = render({ preview: { ...preview, level: null, estHours: null, subtitle: null } })
    expect(html).not.toContain('hours')
    // The language is a name, not the stored code: "English", never "EN".
    expect(html).toContain('English')
    expect(html).not.toContain('EN')
  })
})

/**
 * Arabic reads `l9.shared.hours` and `l9.shared.lessons` as plural messages, and the plural
 * formatter throws on a count that is not a finite number: `plural {n} needs a finite number, got
 * the string "4"`. Both lines used to pass `String(...)`, so this preview rendered nothing at all
 * in Arabic - the whole panel, not the one line. English interpolates `{n}` and accepts anything,
 * which is why every English test above stayed green.
 */
describe('the shared course preview in Arabic', () => {
  const ar = createTranslator('ar')
  const renderAr = () =>
    renderToStaticMarkup(
      React.createElement(SharedCoursePanel, {
        preview,
        access: access(),
        busy: false,
        enrolled: false,
        onEnrol: noop,
        t: ar,
      }),
    )

  it('renders the hours and the lesson count from the row, not a string count', () => {
    const html = renderAr()
    expect(html).toContain(ar.t('l9.shared.hours', { n: preview.estHours ?? 0 }))
    expect(html).toContain(ar.t('l9.shared.lessons', { n: preview.units[0]?.lessonCount ?? 0 }))
  })
})
