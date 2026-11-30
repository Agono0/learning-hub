import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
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

const draw = (kind: string, props: Record<string, unknown> = {}) =>
  renderToString(React.createElement(TemplateRender, { doc: page(kind, props), width: 720, t: en }))

describe('study widgets (VTB-310 rule 3)', () => {
  it('review button names itself and its empty caption', () => {
    const html = draw('reviewButton')
    expect(html).toContain('Start review')
    expect(html).toContain('Reviews what is due')
  })

  it('deck list shows an empty state, never a zero', () => {
    const html = draw('deckList')
    expect(html).toContain('Decks appear here once you have some.')
    expect(html).not.toMatch(/>0</)
  })

  it('card preview shows front and back', () => {
    const html = draw('cardPreview', { front: 'Q side', back: 'A side' })
    expect(html).toContain('Q side')
    expect(html).toContain('A side')
  })

  it('study timer shows its minutes', () => {
    expect(draw('studyTimer', { minutes: 45 })).toContain('45 min')
  })

  it('plan runner says when no plan is chosen', () => {
    expect(draw('blueprintRunner')).toContain('No study plan chosen')
    expect(draw('blueprintRunner', { blueprint: 'Morning warm-up' })).toContain('Morning warm-up')
  })

  it('course outline numbers its lessons and has an empty state', () => {
    const html = draw('courseOutline', { items: 'Basics\nPractice' })
    expect(html).toContain('Basics')
    expect(html.match(/<li/g)?.length).toBe(2)
    expect(draw('courseOutline', { items: '   ' })).toContain('No lessons yet.')
  })

  it('every study widget is offered in the insert list', async () => {
    const { WIDGETS } = await import('@learning-hub/core/template-runtime')
    const study = WIDGETS.filter((w) => w.group === 'study').map((w) => w.kind)
    for (const k of [
      'dueCount',
      'reviewButton',
      'deckList',
      'cardPreview',
      'studyTimer',
      'blueprintRunner',
      'courseOutline',
    ])
      expect(study).toContain(k)
  })

  it('content widgets render with real empty states', () => {
    expect(draw('image')).toContain('No image chosen yet')
    expect(draw('quote', { text: 'Less, but better.', source: 'Dieter Rams' })).toContain(
      'Less, but better.',
    )
    expect(draw('link', { label: 'Read it' })).toContain('no address yet')
    expect(draw('icon', { name: 'book' })).toContain('aria-label="Book"')
  })

  it('progress widgets show a value or an honest empty state', () => {
    expect(draw('streak')).toContain('No data yet')
    expect(draw('streak', { value: 7 })).toContain('7')
    expect(draw('progressRing')).toContain('No data yet')
    expect(draw('progressRing', { value: 60 })).toContain('60%')
    expect(draw('accuracyChart', { value: 84 })).toContain('84%')
    expect(draw('heatmap')).toContain('Study days appear once there are some.')
    expect(draw('examCountdown', { days: 12 })).toContain('12')
    expect(draw('levelBadge', { level: 3 })).toContain('3')
  })

  it('offers the progress widgets in the insert list', async () => {
    const { WIDGETS } = await import('@learning-hub/core/template-runtime')
    const progress = WIDGETS.filter((w) => w.group === 'progress').map((w) => w.kind)
    for (const k of [
      'streak',
      'progressRing',
      'accuracyChart',
      'heatmap',
      'examCountdown',
      'levelBadge',
    ])
      expect(progress).toContain(k)
  })

  it('table draws a header and rows and says when it truncated', () => {
    const html = draw('table', { rows: 'Term | Meaning\nSpacing | Just in time', header: true })
    expect(html).toContain('Term')
    expect(html).toContain('Just in time')
    const wide = draw('table', {
      rows: Array.from({ length: 13 }, (_, i) => `c${i}`).join(' | '),
      header: false,
    })
    expect(wide).toContain('Only the first 12 columns and 200 rows are shown.')
  })
})
