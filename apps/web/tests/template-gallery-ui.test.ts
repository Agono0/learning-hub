/**
 * Template gallery panel (spec 04 PGS-006, PGS-124): the grid states each card's category in its
 * accessible name, a template from a failed pack is disabled with the reason read out, an empty
 * search shows the query and a clear action, and the variable form marks a required field it is
 * missing while the create action stays disabled.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TemplateGalleryView, type TemplateFormState } from '@/components/pages/TemplateGallery'
import type { TemplateCard } from '@learning-hub/core/templates/gallery'

const card = (over: Partial<TemplateCard> = {}): TemplateCard => ({
  id: 'tpl-1',
  title: 'Course notes',
  description: 'Weekly notes for one course',
  categories: ['courses'],
  builtIn: false,
  preview: '## {{course}}\n\nWeek {{week}}',
  disabledReason: null,
  ...over,
})

const render = (over: Parameters<typeof TemplateGalleryView>[0] = {}) =>
  renderToStaticMarkup(
    React.createElement(TemplateGalleryView, {
      cards: [card()],
      counts: { courses: 1, study: 0 },
      ...over,
    }),
  )

describe('template gallery grid', () => {
  it('lays the cards out as a grid and states the category in the use action name', () => {
    const html = render()
    expect(html).toContain('role="grid"')
    expect(html).toContain('role="gridcell"')
    expect(html).toContain('aria-label="Use template: Course notes, Courses"')
    expect(html).toContain('## {{course}}')
  })

  it('shows the chip counts and marks the chosen chip as pressed', () => {
    const html = render({ category: 'courses' })
    expect(html).toContain('Courses (1)')
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('aria-pressed="false"')
  })

  it('disables the use action of a template from a failed pack and reads out why', () => {
    const html = render({
      cards: [card({ disabledReason: 'the pack contains a script' })],
    })
    expect(html).toContain('disabled=""')
    expect(html).toContain('This template cannot be used: the pack contains a script')
  })

  it('shows the query and a clear action when nothing matches', () => {
    const html = render({ cards: [], query: 'zzz' })
    expect(html).toContain('No template matches zzz.')
    expect(html).toContain('Clear the search')
  })

  it('explains an empty category and an empty workspace differently', () => {
    expect(render({ cards: [], category: 'reading' })).toContain(
      'No template in this category yet.',
    )
    expect(render({ cards: [] })).toContain('Save a page as a template to start.')
  })
})

describe('variable form', () => {
  const form: TemplateFormState = {
    templateId: 'tpl-1',
    title: 'Course notes',
    fields: [
      {
        name: 'course',
        label: 'Course name',
        type: 'text',
        editor: 'text',
        value: '',
        required: true,
      },
      {
        name: 'start',
        label: 'Start',
        type: 'date',
        editor: 'date',
        value: '2026-01-05',
        required: false,
      },
    ],
  }

  it('marks a missing required field and keeps the create action disabled', () => {
    const html = render({ form })
    expect(html).toContain('Fill in Course notes')
    expect(html).toContain('Course name needs a value.')
    expect(html).toContain('aria-invalid="true"')
    expect(html).toContain('type="date"')
    expect(html).toContain('disabled=""')
  })

  it('enables the create action once the required field has a value', () => {
    const html = render({
      saveName: 'Weekly plan',
      form: {
        ...form,
        fields: form.fields.map((field) =>
          field.name === 'course' ? { ...field, value: 'Algebra' } : field,
        ),
      },
    })
    expect(html).not.toContain('Course name needs a value.')
    expect(html).not.toContain('disabled=""')
  })
})

describe('save as a template', () => {
  it('keeps the save action disabled until the template has a name', () => {
    expect(render()).toContain('Save this page as a template')
    expect(render()).toContain('disabled=""')
    expect(render({ saveName: 'Weekly plan' })).not.toContain('disabled=""')
  })
})
