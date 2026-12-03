/**
 * KaTeX is 262 KB (esbuild static upper bound) and it was in the first load of every route, because
 * the root layout's error boundary imports `@/ui` and the barrel re-exports `Markdown`. These tests
 * hold the two halves of the fix: the content test that decides whether to load the math pipeline,
 * and the split that keeps the plugins reachable only through the lazily imported module.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { hasMath } from '@/ui/has-math'

const UI = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'ui')
const read = (name: string) => readFileSync(join(UI, name), 'utf8')

describe('hasMath', () => {
  it('is false for text with nothing to typeset', () => {
    expect(hasMath('')).toBe(false)
    expect(hasMath('Plain prose with a [link](https://example.com) and a table.')).toBe(false)
    expect(hasMath('A `code span` and a **strong** word.')).toBe(false)
  })

  it('is true for a $ anywhere, including the currency false positive', () => {
    expect(hasMath('$x^2$')).toBe(true)
    expect(hasMath('$$\\int_0^1 x\\,dx$$')).toBe(true)
    expect(hasMath('It costs $5.')).toBe(true)
  })

  it('is true for the \\( \\[ delimiters and for a ```math fence', () => {
    expect(hasMath('inline \\(x + y\\)')).toBe(true)
    expect(hasMath('display \\[x + y\\]')).toBe(true)
    expect(hasMath('```math\nx^2\n```')).toBe(true)
  })
})

describe('the math plugins are reachable only through the lazily imported module', () => {
  it('Markdown.tsx imports no math plugin', () => {
    const source = read('Markdown.tsx')
    expect(source).not.toContain("'remark-math'")
    expect(source).not.toContain("'rehype-katex'")
    expect(source).not.toContain("from 'katex'")
  })

  it('Markdown.tsx reaches the math pipeline through a dynamic import', () => {
    expect(read('Markdown.tsx')).toContain("import('./MarkdownMath')")
  })

  it('MarkdownMath.tsx is the module that imports them', () => {
    const source = read('MarkdownMath.tsx')
    expect(source).toContain("'remark-math'")
    expect(source).toContain("'rehype-katex'")
  })
})
