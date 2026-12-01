/**
 * The new page settings section (spec 04 PGS-122 rule 1 and 2, PGS-870): the parent picker states the
 * Inbox fallback, the title template shows its tokens and a preview of the title it produces, the
 * default template and the two switches are there, and a refused save is read out.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { NewPageSettingsView } from '@/components/pages/NewPageSettingsPanel'
import type { NewPageSettings } from '@learning-hub/core/pages/new-page'

const settings = (over: Partial<NewPageSettings> = {}): NewPageSettings => ({
  defaultParentId: null,
  titleTemplate: '',
  defaultTemplateId: null,
  autofocusTitle: true,
  autoCards: null,
  ...over,
})

const render = (over: Parameters<typeof NewPageSettingsView>[0] = { settings: settings() }) =>
  renderToStaticMarkup(React.createElement(NewPageSettingsView, over))

describe('new page settings', () => {
  it('names the Inbox fallback and lists the pages a parent can be picked from', () => {
    const html = render({
      settings: settings({ defaultParentId: 'p1' }),
      parents: [{ id: 'p1', title: 'Course', parentId: null }],
    })
    expect(html).toContain('Inbox, or the workspace root')
    expect(html).toContain('<option value="p1" selected="">Course</option>')
  })

  it('shows the tokens and the title the template would produce', () => {
    const html = render({
      settings: settings({ titleTemplate: '{{date}} lecture' }),
      preview: '2026-11-30 lecture',
    })
    expect(html).toContain('Tokens: {{date}}, {{date:YYYY-MM-DD}}, {{time}}, {{counter}}')
    expect(html).toContain('A new page will be called 2026-11-30 lecture')
  })

  it('reflects the title focus and the automatic cards answer', () => {
    const html = render({ settings: settings({ autofocusTitle: false, autoCards: true }) })
    expect(html).toContain('Select the title when the page opens')
    expect(html).toContain('Create cards from the default template automatically')
    expect(html.match(/checked=""/g)?.length).toBe(1)
  })

  it('reads out a save that failed', () => {
    const html = render({ settings: settings(), error: 'The settings did not save.' })
    expect(html).toContain('role="alert"')
    expect(html).toContain('The settings did not save.')
  })
})
