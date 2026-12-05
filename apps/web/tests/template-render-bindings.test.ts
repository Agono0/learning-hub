import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { createStarter } from '@learning-hub/core/template-editor'
import { parseTemplateDocument, type TemplateDocument } from '@learning-hub/core/template-doc'
import { sampleSource, type SourceResult } from '@learning-hub/core/template-runtime'
import { TemplateRender } from '../src/components/template-runtime/TemplateRender'

const en = createTranslator('en').t

/** A page whose single text node reads a data source, with a fallback for a learner. */
function boundDoc(fallback: string): TemplateDocument {
  const base = createStarter('review-dashboard', 'Bound')
  const textId = Object.keys(base.nodes).find((id) => base.nodes[id].kind === 'text')
  if (!textId) throw new Error('starter has no text node')
  const raw = {
    ...base,
    bindings: {
      b1: {
        id: 'b1',
        nodeId: textId,
        prop: 'text',
        expr: { op: 'src', id: 'streak.current' },
        fallback,
      },
    },
  }
  const parsed = parseTemplateDocument(raw)
  if (!parsed.ok) throw new Error(`bad doc: ${JSON.stringify(parsed.issues)}`)
  return parsed.doc
}

describe('TemplateRender bindings (VTB-140)', () => {
  it('draws the bound value when the source answers', () => {
    const html = renderToString(
      React.createElement(TemplateRender, {
        doc: boundDoc('No streak yet'),
        width: 900,
        t: en,
        data: { source: (): SourceResult => ({ status: 'ok', value: '4 days' }) },
      }),
    )
    expect(html).toContain('4 days')
    expect(html).not.toContain('No streak yet')
  })

  it('shows a learner the fallback, never the raw error', () => {
    const html = renderToString(
      React.createElement(TemplateRender, {
        doc: boundDoc('No streak yet'),
        width: 900,
        t: en,
        data: { source: (): SourceResult => ({ status: 'error' }) },
      }),
    )
    expect(html).toContain('No streak yet')
    expect(html).not.toContain('data-binding-error')
    expect(html.toLowerCase()).not.toContain('error')
  })

  it('marks the failed binding for the builder only', () => {
    const html = renderToString(
      React.createElement(TemplateRender, {
        doc: boundDoc('No streak yet'),
        width: 900,
        t: en,
        showBindingErrors: true,
        data: { source: (): SourceResult => ({ status: 'error' }) },
      }),
    )
    expect(html).toContain('data-binding-error="text:source"')
    expect(html).toContain('No streak yet')
  })

  it('treats a missing source as a failure rather than throwing', () => {
    const html = renderToString(
      React.createElement(TemplateRender, { doc: boundDoc('Nothing yet'), width: 900, t: en }),
    )
    expect(html).toContain('Nothing yet')
  })

  it('a sample profile changes the bound value (VTB-220 rule 4)', () => {
    const draw = (profile: 'new' | 'heavy') =>
      renderToString(
        React.createElement(TemplateRender, {
          doc: boundDoc('No streak yet'),
          width: 900,
          t: en,
          data: { source: sampleSource(profile) },
        }),
      )
    expect(draw('new')).toContain('3')
    expect(draw('heavy')).toContain('120')
  })
})
