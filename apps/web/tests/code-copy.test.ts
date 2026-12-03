/**
 * A rendered code block offers a copy button (TXD-002 rule 10), and what it copies is the stored
 * text exactly: the indentation of a Python block comes back, not a trimmed version of it.
 */
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Markdown } from '@/ui/Markdown'
import { codeTextOf } from '@/ui/CodeBlock'

const python = '```python\ndef f():\n    if x:\n        return 1\n    pass\n```'

describe('a code block in rendered Markdown', () => {
  it('offers a copy button next to the block', () => {
    const html = renderToStaticMarkup(createElement(Markdown, { children: python }))
    expect(html).toContain('Copy code')
    expect(html).toContain('<pre')
    expect(html).toContain('return 1')
  })

  it('keeps the code text, indentation and all, inside the pre', () => {
    const html = renderToStaticMarkup(createElement(Markdown, { children: python }))
    expect(html).toContain('    if x:')
    expect(html).toContain('        return 1')
  })
})

describe('what the copy takes', () => {
  it('is the element text, never trimmed or collapsed', () => {
    const stored = 'def f():\n    if x:\n        return 1\n'
    expect(codeTextOf({ textContent: stored })).toBe(stored)
    expect(codeTextOf({ textContent: stored })).not.toBe(stored.trim())
  })

  it('is empty when there is no block to copy', () => {
    expect(codeTextOf(null)).toBe('')
  })
})

describe('a rendered table is readable by a screen reader', () => {
  it('gives header cells a column scope', () => {
    const table = '| Name | Age |\n| --- | --- |\n| Ann | 31 |'
    const html = renderToStaticMarkup(createElement(Markdown, { children: table }))
    // Order independent: the header cell also carries dir="auto", and the next attribute added must not break this.
    expect(html).toMatch(/<th\b[^>]*\sscope="col"/)
    expect(html).toContain('<td')
  })
})
