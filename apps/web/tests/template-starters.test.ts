import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { STARTERS, createStarter, type StarterId } from '@learning-hub/core/template-editor'
import { recordsStudyActivity } from '@learning-hub/core/template-runtime'
import { StarterPicker } from '../src/components/template-studio/TemplateStudio'
import { TemplateEditor } from '../src/components/template-studio/TemplateEditor'
import { TemplateRender } from '../src/components/template-runtime/TemplateRender'

const en = createTranslator('en').t

describe('starters (VTB-260)', () => {
  it('ships the four starters the spec asks for', () => {
    const ids = STARTERS.map((s) => s.id)
    for (const id of ['blank', 'review-dashboard', 'subject-hub', 'exam-plan'] as StarterId[])
      expect(ids).toContain(id)
  })

  it('gives every starter three breakpoints and renders at each width', () => {
    for (const s of STARTERS) {
      const doc = createStarter(s.id, 'Starter test')
      expect(doc.breakpoints.map((b) => b.id)).toEqual(['base', 'tablet', 'desktop'])
      for (const width of [360, 800, 1200]) {
        const html = renderToString(React.createElement(TemplateRender, { doc, width, t: en }))
        expect(html.length).toBeGreaterThan(20)
        expect(html).not.toContain('data-binding-error')
      }
    }
  })

  it('names the learning widgets a starter uses', () => {
    const html = renderToString(React.createElement(StarterPicker, { t: en, onPick: () => {} }))
    expect(html).toContain('Subject hub')
    expect(html).toContain('Exam plan')
    expect(html).toContain('Uses Cards due, Review button')
    expect(html).toContain('Blank page, add widgets as you go.')
  })

  it('knows which starters record study activity', () => {
    expect(recordsStudyActivity(createStarter('blank', 'Blank'))).toBe(false)
    expect(recordsStudyActivity(createStarter('review-dashboard', 'Review'))).toBe(true)
    expect(recordsStudyActivity(createStarter('subject-hub', 'Subject'))).toBe(true)
    expect(recordsStudyActivity(createStarter('exam-plan', 'Exam'))).toBe(true)
  })

  it('warns, never blocks, on a notes-only page', () => {
    const html = renderToString(
      React.createElement(TemplateEditor, {
        doc: createStarter('blank', 'Notes only'),
        t: en,
        onChange: () => {},
        onBack: () => {},
      }),
    )
    expect(html).toContain('data-testid="notes-only-warning"')
    expect(html).toContain('No widget here records study activity yet')
    // The page still validates and the editor is still usable.
    expect(html).toContain('No problems found')
  })

  it('does not warn when a starter has a review button', () => {
    const html = renderToString(
      React.createElement(TemplateEditor, {
        doc: createStarter('review-dashboard', 'Review'),
        t: en,
        onChange: () => {},
        onBack: () => {},
      }),
    )
    expect(html).not.toContain('data-testid="notes-only-warning"')
  })
})
