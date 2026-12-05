import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { CATALOGS, createTranslator } from '@learning-hub/core/i18n/index'
import { ar as arL11TemplateBuilder } from '@learning-hub/core/i18n/catalogs/lanes/l11-template-builder.ar'
import { defaultProps } from '@learning-hub/core/template-runtime'
import { newNodeId, parseTemplateDocument } from '@learning-hub/core/template-doc'
import { TemplateRender } from '../src/components/template-runtime/TemplateRender'

const en = createTranslator('en').t

/** A one-node page for a widget kind, built the way the editor builds it. */
function page(kind: string, props: Record<string, unknown> = {}) {
  const root = newNodeId(() => 0.1)
  const node = newNodeId(() => 0.2)
  const raw = {
    schema: 1,
    templateId: 'tpl-study',
    title: 'Study',
    pages: [{ id: 'main', title: 'Main', root }],
    nodes: {
      [root]: { id: root, kind: 'stack', props: defaultProps('stack'), children: [node] },
      [node]: { id: node, kind, props: { ...defaultProps(kind), ...props } },
    },
    breakpoints: [{ id: 'base', label: 'Phone', condition: { type: 'none' } }],
  }
  const r = parseTemplateDocument(raw)
  if (!r.ok) throw new Error(`bad doc: ${JSON.stringify(r.issues)}`)
  return r.doc
}

// The Arabic lane is loaded on demand in the app and nothing loads it in this test, so merge it here.
const ar = createTranslator('ar', {
  ...CATALOGS,
  ar: { ...CATALOGS.ar, ...arL11TemplateBuilder },
}).t
function find(doc: ReturnType<typeof page>) {
  return Object.keys(doc.nodes).find((id) => doc.nodes[id].kind !== 'stack')!
}
function draw(
  kind: string,
  props: Record<string, unknown> = {},
  value?: unknown,
  live = true,
  t = en,
) {
  const doc = page(kind, props)
  const id = find(doc)
  const inputs = {
    values: value === undefined ? {} : { [id]: value },
    ...(live ? { onChange: () => {} } : {}),
  }
  return renderToString(React.createElement(TemplateRender, { doc, width: 720, t, inputs }))
}

describe('input widgets (VTB-310 rule 5)', () => {
  it('draws read only with a hint in the builder edit view', () => {
    for (const kind of [
      'noteField',
      'checklist',
      'choice',
      'reflectionPrompt',
      'confidenceRating',
    ]) {
      const html = draw(kind, {}, undefined, false)
      expect(html, kind).toContain(en('template.input.previewOnly'))
      expect(html, kind).toMatch(/disabled/)
    }
  })

  it('note field shows the stored text with a counter and its limit', () => {
    const html = draw('noteField', { maxLength: 100 }, 'Spacing beats cramming')
    expect(html).toContain('Spacing beats cramming')
    expect(html).toContain('22 of 100')
    expect(html).toContain('maxLength="100"')
  })

  it('clips a stored value that is longer than the current limit', () => {
    const html = draw('reflectionPrompt', { maxLength: 50 }, 'x'.repeat(80))
    expect(html).toContain('x'.repeat(50))
    expect(html).not.toContain('x'.repeat(51))
  })

  it('checklist ticks stored items and counts them, and drops items that no longer exist', () => {
    const html = draw('checklist', { items: 'One\nTwo\nThree' }, ['Two', 'Gone'])
    expect((html.match(/checked=""/g) ?? []).length).toBe(1)
    expect(html).toContain('1 of 3 done')
  })

  it('a checklist or choice with no entries says so instead of drawing nothing', () => {
    expect(draw('checklist', { items: '  \n ' })).toContain('Nothing to pick yet')
    expect(draw('choice', { options: '' })).toContain('Nothing to pick yet')
  })

  it('choice is a radio group unless more than one answer is allowed', () => {
    const one = draw('choice', { options: 'A\nB' }, ['B'])
    expect(one).toContain('type="radio"')
    expect((one.match(/checked=""/g) ?? []).length).toBe(1)
    const many = draw('choice', { options: 'A\nB', multiple: true }, ['A', 'B'])
    expect(many).toContain('type="checkbox"')
    expect((many.match(/checked=""/g) ?? []).length).toBe(2)
  })

  it('rating draws the scale as a radio group and marks only the stored value', () => {
    const html = draw('confidenceRating', { max: 4 }, 3)
    expect(html).toContain('role="radiogroup"')
    expect((html.match(/role="radio"/g) ?? []).length).toBe(4)
    expect((html.match(/aria-checked="true"/g) ?? []).length).toBe(1)
    expect(html).toContain('Rate 3 of 4')
  })

  it('ignores a rating outside the scale', () => {
    const html = draw('confidenceRating', { max: 4 }, 9)
    expect(html).not.toContain('aria-checked="true"')
  })

  it('has Arabic strings and auto direction on learner text', () => {
    const html = draw('noteField', { prompt: 'ملاحظاتك' }, 'نص', true, ar)
    expect(html).toContain('dir="auto"')
    expect(html).toContain('2 من 2000')
    expect(draw('confidenceRating', {}, 2, true, ar)).toContain('قيّم 2 من 5')
  })
})
