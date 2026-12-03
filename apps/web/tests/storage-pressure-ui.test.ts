/**
 * The storage panel (spec PGS-355): the use against the quota, the pressure word, what clearing
 * would free and the offline limit. The numbers come from the core rules, not from the view.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { StoragePressureView, formatBytes } from '../src/components/pages/StoragePressurePanel'
import type { StorageEntry } from '@learning-hub/core/pages/storage-pressure'
import { createTranslator } from '@learning-hub/core/i18n/index'
const en = createTranslator('en').t

const MB = 1024 * 1024
const render = (
  usage: number | undefined,
  quota: number | undefined,
  entries: StorageEntry[] = [],
) => renderToStaticMarkup(React.createElement(StoragePressureView, { usage, quota, entries }))

describe('storage panel', () => {
  it('shows the use against the quota', () => {
    expect(render(50 * MB, 100 * MB)).toContain('Using 50 MB of 100 MB')
  })

  it('says the browser does not report storage when there is no figure', () => {
    const html = render(undefined, undefined)
    expect(html).toContain('The browser does not report its storage.')
    expect(html).not.toContain('Using')
  })

  it('names the pressure level at each step', () => {
    expect(render(10 * MB, 100 * MB)).toContain('There is room to keep working.')
    expect(render(85 * MB, 100 * MB)).toContain(en('storage.warning'))
    expect(render(99 * MB, 100 * MB)).toContain('Storage is full.')
  })

  it('lists the categories only when there is something to count', () => {
    const empty = render(10 * MB, 100 * MB)
    expect(empty).not.toContain('What takes the space')
    const filled = render(10 * MB, 100 * MB, [
      { category: 'pages', bytes: 2 * MB },
      { category: 'attachments', bytes: 4 * MB },
    ])
    expect(filled).toContain('What takes the space')
    expect(filled).toContain('pages: 2 MB')
    expect(filled).toContain('attachments: 4 MB')
  })

  it('states the size of the cached files it will clear and what it will not touch', () => {
    const html = render(10 * MB, 100 * MB, [
      { category: 'attachments', bytes: 4 * MB },
      { category: 'previews', bytes: MB },
      { category: 'queue', bytes: 3 * MB },
      { category: 'attachments', bytes: 2 * MB, pinnedOffline: true },
    ])
    expect(html).toContain('The cached files to clear total 5 MB.')
    expect(html).toContain('A space can be kept offline up to 200 MB.')
  })

  it('says when nothing is cached', () => {
    expect(render(10 * MB, 100 * MB, [{ category: 'pages', bytes: MB }])).toContain(
      'There is nothing cached to clear.',
    )
  })

  it('reads bytes in the unit that fits', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2 KB')
    expect(formatBytes(5 * MB)).toBe('5 MB')
  })
})
