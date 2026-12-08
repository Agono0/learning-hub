/**
 * A caption's field re-measures itself when the caption changes (#3963).
 *
 * `PictureCaption` grows its textarea from `scrollHeight` in an effect whose list is
 * `[caption, editable]`. Neither value is read in the body - it measures the node it holds in a ref -
 * so Biome reports both as "more dependencies than necessary". They are the signal that the text
 * changed and that the field was remounted, which is the only reason the effect exists.
 *
 * jsdom gives every element a `scrollHeight` of 0, so the getter is replaced here with one the test
 * moves between renders. If `caption` were dropped from the list the second render would not re-run
 * the effect and the height would stay at the first value.
 *
 * Render test only; nothing was run when this file was written.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { PictureCaption } from '../../src/components/pages/designer/PictureCaption'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'en', dir: 'ltr', t: (key: string) => key }),
}))

afterEach(cleanup)

describe('PictureCaption', () => {
  it('re-measures the field when the caption changes', () => {
    let measured = 40
    Object.defineProperty(HTMLTextAreaElement.prototype, 'scrollHeight', {
      configurable: true,
      get: () => measured,
    })

    const { container, rerender } = render(
      <PictureCaption caption="one line" hasPicture editable locale="en" onChange={() => {}} />,
    )
    const field = container.querySelector('textarea') as HTMLTextAreaElement
    expect(field.style.height).toBe('40px')

    measured = 80
    rerender(
      <PictureCaption
        caption={'one line\ntwo lines'}
        hasPicture
        editable
        locale="en"
        onChange={() => {}}
      />,
    )
    expect(field.style.height).toBe('80px')
  })
})
