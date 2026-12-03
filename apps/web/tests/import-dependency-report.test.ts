/** Server render for the import dependency report (LMS-213). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  ImportDependencyReport,
  type ImportDependenciesView,
} from '../src/components/ImportDependencyReport'
const en = createTranslator('en').t

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const ar = createTranslator('ar')

const missing: ImportDependenciesView = {
  unresolved: [
    {
      kind: 'course',
      name: 'intro-stats',
      message: 'This course needs "intro-stats", which this app does not have.',
    },
    {
      kind: 'bank',
      name: 'Midterm bank',
      message:
        'The question bank "Midterm bank" is not in this app; the exercises were copied instead.',
    },
  ],
  draft: true,
  publishRefusal: 'This course cannot be published until it is linked to "intro-stats".',
}

describe('ImportDependencyReport', () => {
  it('names each missing dependency, the draft state and the refusal', () => {
    const out = html(React.createElement(ImportDependencyReport, { deps: missing, t }))
    expect(out).toContain('intro-stats')
    expect(out).toContain('Midterm bank')
    expect(out).toContain('imported as a draft')
    expect(out).toContain('cannot be published')
    expect(out).toContain(en('l9.deps.import.noPlaceholder'))
  })

  it('says the course is clear when nothing is missing', () => {
    const out = html(
      React.createElement(ImportDependencyReport, {
        deps: { unresolved: [], draft: false, publishRefusal: null },
        t,
      }),
    )
    expect(out).toContain('Every dependency this course names is already here.')
    expect(out).not.toContain('imported as a draft')
  })

  it('mirrors in Arabic', () => {
    const out = html(React.createElement(ImportDependencyReport, { deps: missing, t: ar }))
    expect(out).toContain('dir="rtl"')
  })
})
