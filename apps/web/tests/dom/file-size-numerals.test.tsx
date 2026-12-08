/**
 * A file size is a quantity on screen: `3.0 MB` on a page, in the print view and in the public
 * reader, which is the one surface a stranger sees.
 *
 * `formatFileSize` in core was Latin by construction (`toFixed(1)` and hard-coded units) and the
 * three media renderers called it directly, so a reader on `arab` saw `1.5 KB` beside Arabic body
 * text. The assertion that fails on the old code is the negative one: with the preference on
 * `arab`, the Latin size string is gone from the rendered block.
 */
import { cleanup, render, screen } from '@testing-library/react'
import { formatSize } from '@learning-hub/core/i18n/format-options'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { BlockRenderProps } from '../../src/components/pages/editor/contract'
import { editorRenderers } from '../../src/components/pages/editor/renderers'
import { formatAppSize } from '../../src/lib/format'

const noop = () => {}

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
  window.localStorage.setItem('language.numerals', JSON.stringify('arab'))
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('a file size follows the numeral preference', () => {
  it('formats a byte count in Arabic-Indic digits and keeps the unit', () => {
    expect(formatSize(512, 'ar')).toBe('٥١٢ B')
    expect(formatSize(1536, 'ar')).toBe('١٫٥ KB')
    expect(formatSize(3 * 1024 * 1024, 'ar')).toBe('٣ MB')
    expect(formatSize(1536, 'ar')).not.toMatch(/[0-9]/)
    // The store-driven wrapper the app surfaces call reads the same two settings.
    expect(formatAppSize(1536)).toBe('١٫٥ KB')
  })

  it('renders the media block size with no Latin size string', () => {
    const Media = editorRenderers.media!
    const meta = {
      kind: 'media',
      mediaKind: 'file',
      src: 'assets/r.zip',
      name: 'r.zip',
      size: 1536,
    } as BlockRenderProps['meta']
    render(
      <Media source="" dir="rtl" meta={meta} activate={noop} readOnly={false} renderers={null} />,
    )
    const text = screen.getByRole('link').textContent ?? ''
    expect(text).toContain('١٫٥ KB')
    expect(text).not.toContain('1.5')
  })
})
