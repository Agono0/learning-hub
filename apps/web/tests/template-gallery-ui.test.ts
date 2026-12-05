/**
 * Template gallery panel (spec 04 PGS-006, PGS-124): the grid states each card's category in its
 * accessible name, a template from a failed pack is disabled with the reason read out, an empty
 * search shows the query and a clear action, and the variable form marks a required field it is
 * missing while the create action stays disabled.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  TemplateGalleryView,
  type PackPreview,
  type TemplateFormState,
} from '@/components/pages/TemplateGallery'
import type { TemplateCard } from '@learning-hub/core/templates/gallery'
import { createTranslator } from '@learning-hub/core/i18n/index'
const en = createTranslator('en').t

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

/** The opening tag of the button whose label is `label`, so a check is about that one button. */
const buttonTag = (html: string, label: string): string => {
  const at = html.indexOf(`>${label}</button>`)
  if (at === -1) throw new Error(`no button labelled ${label}`)
  return html.slice(html.lastIndexOf('<button', at), at + 1)
}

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
    expect(render({ cards: [] })).toContain(en('template.gallery.empty'))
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
    expect(buttonTag(html, 'Create page')).not.toContain('disabled')
  })
})

describe('template packs', () => {
  const preview = (over: Partial<PackPreview> = {}): PackPreview => ({
    fingerprint: 'abc',
    pack: {
      name: 'Study pack',
      author: 'Someone',
      license: 'CC0-1.0',
      formatVersion: 1,
      templates: 1,
    },
    templates: [{ title: 'Lecture note', category: 'study', copy: false, variables: ['course'] }],
    assets: [],
    problems: [],
    warnings: [],
    bytes: 2048,
    ...over,
  })

  it('shows the pack summary and lets the import run', () => {
    const html = render({ pack: preview() })
    expect(html).toContain('Study pack, 1 templates, 2048')
    expect(html).toContain('Lecture note - course')
    expect(html).not.toContain('This pack was refused')
    expect(buttonTag(html, 'Import pack')).not.toContain('disabled')
  })

  it('names the offending entry and disables the import when the pack is refused', () => {
    const html = render({
      pack: preview({
        problems: [
          { code: 'script', entry: 'assets/run.js', detail: 'the entry is a script file' },
        ],
      }),
    })
    expect(html).toContain('This pack was refused')
    expect(html).toContain('the entry is a script file')
    expect(buttonTag(html, 'Import pack')).toContain('disabled')
  })

  it('warns about an unknown license and shows the report with its undo', () => {
    const html = render({
      pack: preview({
        pack: { name: 'Pack', author: null, license: null, formatVersion: 1, templates: 1 },
      }),
      packReport: 'Imported 1 template.\nLecture note',
      canUndoPack: true,
    })
    expect(html).toContain('No license stated')
    expect(html).toContain('Imported 1 template.')
    expect(buttonTag(html, 'Undo the import')).not.toContain('disabled')
  })
})

describe('save as a template', () => {
  it('keeps the save action disabled until the template has a name', () => {
    expect(render()).toContain('Save this page as a template')
    expect(buttonTag(render(), 'Save as template')).toContain('disabled')
    expect(buttonTag(render({ saveName: 'Weekly plan' }), 'Save as template')).not.toContain(
      'disabled',
    )
  })
})
