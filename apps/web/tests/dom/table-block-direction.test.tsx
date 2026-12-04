/**
 * The arrow keys a reader actually presses in a table cell, in a table drawn right to left.
 *
 * `edgeMove` has its own unit test. What that cannot show is that the component feeds it the two
 * directions it needs: the cell's own (its text, because the inputs are `dir="auto"`) and the
 * table's (the page around it). This presses the keys through the real handler and asserts which
 * cell the reader lands in.
 *
 * happy-dom resolves no CSS direction at all - `getComputedStyle(el).direction` is `ltr` even with
 * an explicit `dir="rtl"` on the element - so the stub below answers that one question the way a
 * browser would: an explicit dir wins, `auto` follows the text's script, and otherwise the nearest
 * ancestor with a dir decides. Everything else about the handler is untouched.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { TableBlock } from '../../src/components/pages/blocks/TableBlock'

const real = window.getComputedStyle.bind(window)

function directionOf(el: Element): 'ltr' | 'rtl' {
  const own = el.getAttribute('dir')
  if (own === 'rtl' || own === 'ltr') return own
  if (own === 'auto')
    return /[\u0600-\u06FF]/.test((el as HTMLInputElement).value ?? '') ? 'rtl' : 'ltr'
  const near = el.closest('[dir="rtl"], [dir="ltr"]')
  return near?.getAttribute('dir') === 'rtl' ? 'rtl' : 'ltr'
}

beforeEach(() => {
  vi.spyOn(window, 'getComputedStyle').mockImplementation((el: Element) => {
    const realStyle = real(el as HTMLElement)
    return { ...realStyle, direction: directionOf(el) } as CSSStyleDeclaration
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const t = (key: string) => key
const table = {
  headerRow: false,
  headerCol: false,
  cells: [
    ['مرحبا', 'عالم'],
    ['ثاني', 'سطر'],
  ],
}

const latinTable = {
  headerRow: false,
  headerCol: false,
  cells: [
    ['hello', 'world'],
    ['second', 'row'],
  ],
}

function renderIn(dir: 'rtl' | 'ltr', props: typeof table = table) {
  const wrapper = document.createElement('div')
  wrapper.setAttribute('dir', dir)
  document.body.appendChild(wrapper)
  const onChange = vi.fn()
  render(<TableBlock props={props} t={t} onChange={onChange} />, { container: wrapper })
  return { onChange, wrapper }
}

/** The cell inputs in document order, which is the data order. */
function cells() {
  return Array.from(document.querySelectorAll('input')) as HTMLInputElement[]
}

describe('arrow keys in a table drawn right to left', () => {
  it('leaves an Arabic cell on the left edge into the next column, which is drawn on that side', () => {
    renderIn('rtl')
    const first = cells()[0]
    first.focus()
    first.setSelectionRange(first.value.length, first.value.length)

    const notPrevented = fireEvent.keyDown(first, { key: 'ArrowLeft' })

    // The key left the cell, so the browser's own caret move was cancelled.
    expect(notPrevented).toBe(false)
    expect(document.activeElement).toBe(cells()[1])
  })

  it('leaves the same key to the caret at the end of the text when the reader presses the other way', () => {
    renderIn('rtl')
    const first = cells()[0]
    first.focus()
    first.setSelectionRange(first.value.length, first.value.length)

    const notPrevented = fireEvent.keyDown(first, { key: 'ArrowRight' })

    // Right at the end of right-to-left text is back inside the text, not out to the next cell.
    expect(notPrevented).toBe(true)
    expect(document.activeElement).toBe(first)
  })

  it('still moves right through a left-to-right table the way it always did', () => {
    renderIn('ltr', latinTable)
    const first = cells()[0]
    first.focus()
    first.setSelectionRange(first.value.length, first.value.length)

    const notPrevented = fireEvent.keyDown(first, { key: 'ArrowRight' })

    expect(notPrevented).toBe(false)
    expect(document.activeElement).toBe(cells()[1])
  })
})
