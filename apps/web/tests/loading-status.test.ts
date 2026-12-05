/**
 * @file apps/web/tests/loading-status.test.ts
 * @description The sentence that makes a skeleton screen audible (spec 16.86 FBK-001).
 *
 * `Skeleton` is `aria-hidden`, which is right for the block itself and wrong for the screen: a
 * panel that shows three skeletons and nothing else reads as an empty panel. `LoadingStatus` is the
 * status line the spec asks for, and these tests pin its semantics and the two panels that now use
 * it instead of standing silent while they load.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { LoadingStatus, Skeleton } from '../src/ui/Feedback'

const h = React.createElement

const source = (rel: string): string =>
  readFileSync(fileURLToPath(new URL(`../src/${rel}`, import.meta.url)), 'utf8')

describe('the loading line', () => {
  it('is a polite status region, not a decorative span', () => {
    const html = renderToStaticMarkup(h(LoadingStatus, {}))
    expect(html).toContain('role="status"')
    expect(html).toContain('sr-only')
    expect(html).toContain('Loading…')
  })

  it('takes the words of the screen it is on', () => {
    const html = renderToStaticMarkup(h(LoadingStatus, { label: 'Building the plan…' }))
    expect(html).toContain('Building the plan…')
    expect(html).not.toContain('Loading…')
  })

  it('stays out of the way of the eye', () => {
    const html = renderToStaticMarkup(h(LoadingStatus, {}))
    expect(html).toContain('class="sr-only"')
    expect(html).not.toContain('aria-hidden')
  })

  it('is still hidden from assistive tech as a skeleton', () => {
    // The block itself must stay hidden; the status line is what carries the meaning.
    const html = renderToStaticMarkup(h(Skeleton, { className: 'h-4' }))
    expect(html).toContain('aria-hidden')
  })
})

describe('the panels that used to load silently', () => {
  it('the plan builder says it is building', () => {
    const text = source('components/TonightConsolidationPanel.tsx')
    expect(text).toContain('<LoadingStatus label="Building the plan…" />')
    expect(text).toMatch(/isPending \? \(\s*<div>/)
  })

  it('the pace card says it is loading the pace', () => {
    const text = source('components/CoveragePaceCard.tsx')
    expect(text).toContain('<LoadingStatus label="Loading your pace…" />')
  })

  it('is exported from the shared ui entry point', () => {
    expect(source('ui/index.ts')).toContain('LoadingStatus')
  })
})
