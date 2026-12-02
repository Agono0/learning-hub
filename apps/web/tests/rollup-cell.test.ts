/**
 * PRM-036's visible surface: a partial cell keeps the reader's number and says it is partial, and a
 * formula over a row the reader cannot open reads as restricted input rather than as zero.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { RollupCell, rollupText } from '../src/components/databases/RollupCell'

const html = (element: React.ReactElement) => renderToStaticMarkup(element)

describe('a rollup cell', () => {
  it('shows an exact value with no partial mark when nothing was withheld', () => {
    const out = html(React.createElement(RollupCell, { value: 42, partial: false }))
    expect(out).toContain('42')
    expect(out).not.toContain('data-rollup-partial')
    expect(out).not.toContain('decoration-dotted')
  })

  it('marks a partial value, keeps the reader number and explains it', () => {
    const out = html(React.createElement(RollupCell, { value: 42, partial: true }))
    expect(out).toContain('42')
    expect(out).toContain('data-rollup-partial')
    expect(out).toContain('Calculated from rows you can see')
    expect(out).toContain('decoration-dotted')
  })

  it('reads restricted input as an error state, never as zero', () => {
    const out = html(React.createElement(RollupCell, { value: 0, partial: true, restricted: true }))
    expect(out).toContain('Restricted input')
    expect(out).toContain('rows you cannot open')
    expect(out).not.toContain('>0<')
  })

  it('reads a list and a date as text', () => {
    expect(rollupText(['a', 'b'])).toBe('a, b')
    expect(rollupText({ start: '2026-12-01' } as never)).toBe('2026-12-01')
    expect(rollupText(null)).toBe('')
  })
})
