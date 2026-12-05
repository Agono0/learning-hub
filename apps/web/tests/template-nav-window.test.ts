import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { createStarter } from '@learning-hub/core/template-editor'
import {
  newNodeId,
  parseTemplateDocument,
  type TemplateDocument,
} from '@learning-hub/core/template-doc'
import { TemplateEditor } from '../src/components/template-studio/TemplateEditor'

const en = createTranslator('en').t

/** Small deterministic PRNG, so every generated id differs. */
const seq = () => {
  let a = 0x9e3779b9
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A page with `count` text nodes, built the way the editor builds them. */
function bigPage(count: number): TemplateDocument {
  const random = seq()
  const root = newNodeId(random)
  const children: string[] = []
  const nodes: Record<string, unknown> = {
    [root]: { id: root, kind: 'stack', props: {}, children },
  }
  for (let i = 0; i < count; i++) {
    const id = newNodeId(random)
    nodes[id] = { id, kind: 'text', props: { text: `Row ${i}` } }
    children.push(id)
  }
  const r = parseTemplateDocument({
    schema: 1,
    templateId: newNodeId(random),
    title: 'Big',
    pages: [{ id: 'main', title: 'Main', root }],
    nodes,
    breakpoints: [{ id: 'base', label: 'Phone', condition: { type: 'none' } }],
  })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}

const draw = (doc: TemplateDocument) =>
  renderToString(
    React.createElement(TemplateEditor, { doc, t: en, onChange: () => {}, onBack: () => {} }),
  )

describe('navigator windowing (VTB-230 rule 5)', () => {
  it('draws every row of a small tree', () => {
    const html = draw(createStarter('review-dashboard', 'Small', seq()))
    expect(html).not.toContain('data-testid="nav-window"')
    expect(html).toContain('role="tree"')
  })

  it('windows a tree over 300 rows instead of drawing them all', () => {
    const html = draw(bigPage(320))
    expect(html).toContain('data-testid="nav-window"')
    const drawn = (html.match(/role="treeitem"/g) ?? []).length
    expect(drawn).toBeLessThan(60)
  })
})
