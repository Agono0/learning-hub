/** Server render of the export panel (LMS-203): format and exclusions are on screen before it runs. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { EXPORT_EXCLUSIONS, EXPORT_FORMAT_NOTE, EXPORT_COPY_NOTE } from '@learning-hub/core/courses'
import { en as l9CoursesSocial } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social'
import { ExportInfoBody, LearnerExportPanel } from '../src/components/LearnerExportPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

describe('LearnerExportPanel', () => {
  it('states the format, the copy note and each exclusion', () => {
    const out = html(
      React.createElement(ExportInfoBody, {
        info: {
          format: EXPORT_FORMAT_NOTE,
          copyNote: EXPORT_COPY_NOTE,
          excludes: EXPORT_EXCLUSIONS,
        },
        t: createTranslator('en'),
      }),
    )
    expect(out).toContain('export-format')
    expect(out).toContain('This is a copy')
    for (const e of EXPORT_EXCLUSIONS) expect(out).toContain(e.why.slice(0, 20))
  })

  it('says the never-kept limits apply to the file, without repeating them', () => {
    const out = html(
      React.createElement(ExportInfoBody, {
        info: {
          format: EXPORT_FORMAT_NOTE,
          copyNote: EXPORT_COPY_NOTE,
          excludes: EXPORT_EXCLUSIONS,
        },
        t: createTranslator('en'),
      }),
    )
    expect(out).toContain(l9CoursesSocial['l9.exp.sameLimits'])
    expect(out).not.toContain('never records')
  })

  it('renders a loading status first, in Arabic with rtl', () => {
    const out = html(React.createElement(LearnerExportPanel, { locale: 'ar' }))
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('role="status"')
  })
})
