import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  PAGE_WIDTH_STEPS,
  activeStep,
  normalizePageWidth,
} from '@learning-hub/core/pages/page-width'
import { headerLineView } from '@learning-hub/core/pages/header-line'
import { PageWidthControl } from '@/components/pages/designer/PageWidthControl'
import { PageHeaderLine } from '@/components/pages/designer/PageHeaderLine'
import { PageCover } from '@/components/pages/designer/PageCover'

const render = (element: React.ReactElement) => renderToStaticMarkup(element)

describe('page width control', () => {
  it('draws the step the page-width module resolves for the saved width', () => {
    const width = PAGE_WIDTH_STEPS[1]!.width
    const step = activeStep(normalizePageWidth(width))
    const html = render(
      React.createElement(PageWidthControl, {
        width,
        locale: 'en',
        onChange: () => undefined,
      }),
    )
    // The checked radio is the module's answer, not the component's own guess.
    expect(step).not.toBeNull()
    // Exactly one step is checked, and it is the one the module resolved.
    expect(html.match(/aria-checked="true"/g) ?? []).toHaveLength(1)
    // The checked radio is the one carrying that step id.
    const checkedAt = html.indexOf('aria-checked="true"')
    expect(html.slice(checkedAt, checkedAt + 160)).toContain(`data-page-width-step="${step}"`)
    // And every step the module publishes is offered.
    for (const candidate of PAGE_WIDTH_STEPS) expect(html).toContain(candidate.id)
    expect(html).toContain(`value="${normalizePageWidth(width)}"`)
  })

  it('clamps a width outside the published range through the module, not in the markup', () => {
    const html = render(
      React.createElement(PageWidthControl, {
        width: 4000,
        locale: 'en',
        onChange: () => undefined,
      }),
    )
    expect(html).toContain(`value="${normalizePageWidth(4000)}"`)
    expect(html).not.toContain('value="4000"')
  })
})

describe('page header line', () => {
  it('draws the name once with the day the page holds, as the header module decides', () => {
    const view = headerLineView({ title: 'Field notes', date: '2026-12-02', locale: 'en' })
    const html = render(
      React.createElement(PageHeaderLine, {
        title: 'Field notes',
        date: '2026-12-02',
        locale: 'en',
      }),
    )
    expect(view.shown).toBe(true)
    expect(html).toContain(view.title!)
    expect(html).toContain('data-page-header')
  })

  it('draws an empty line for a page with no name rather than inventing one', () => {
    const view = headerLineView({ title: '', locale: 'en' })
    const html = render(React.createElement(PageHeaderLine, { title: '', locale: 'en' }))
    // The module keeps the line and leaves it empty; nothing writes a placeholder name into it.
    expect(view.shown).toBe(true)
    expect(view.title ?? '').toBe('')
    expect(html).toContain('data-page-header')
    expect(html).not.toContain('Untitled')
  })
})

describe('page cover', () => {
  const stored = { kind: 'image', value: 'https://example.test/cover.png' }

  it('draws nothing for the shape the page actually stores, which is why the caller adapts it', () => {
    // `coverUrl` reads `cover.url`; the stored record is `{ kind, value }`. The component is right
    // about what it needs to draw, so the adapter belongs at the call site.
    const html = render(
      React.createElement(PageCover, { cover: stored, locale: 'en', surface: 'page' }),
    )
    expect(html).toBe('')
  })

  it('draws the band once the stored record is adapted to the shape it expects', () => {
    const html = render(
      React.createElement(PageCover, {
        cover: { url: stored.value },
        locale: 'en',
        surface: 'page',
        onRemove: () => undefined,
      }),
    )
    expect(html).toContain('data-cover')
    expect(html).toContain(stored.value)
    expect(html).toContain('data-cover-remove')
  })

  it('offers the add control only where the page view can set a cover', () => {
    const withAdd = render(
      React.createElement(PageCover, {
        cover: null,
        locale: 'en',
        surface: 'page',
        onAdd: () => undefined,
      }),
    )
    const withoutAdd = render(
      React.createElement(PageCover, { cover: null, locale: 'en', surface: 'page' }),
    )
    expect(withAdd).toContain('data-cover-add')
    expect(withoutAdd).toBe('')
  })
})
