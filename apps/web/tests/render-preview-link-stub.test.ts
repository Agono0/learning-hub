/**
 * The harness `next/link` stub, rendered to real markup: the props only the Next router consumes
 * are dropped instead of reaching the anchor, which is what put `Received `false` for a
 * non-boolean attribute `prefetch`` on every harness shot of a page that passes one. Stand-in
 * proof only - `react-dom/server` in the node environment, no browser and no click.
 */
import { describe, expect, it, vi } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Link from '../render-preview/stub-link'

const ROUTER_ONLY = ['prefetch', 'replace', 'scroll', 'passHref', 'legacyBehavior'] as const

describe('the harness next/link stub', () => {
  it('drops the router-only props instead of handing them to the DOM', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    try {
      const html = renderToStaticMarkup(
        React.createElement(
          Link,
          {
            href: '/courses/desk?courseId=1',
            prefetch: false,
            replace: true,
            scroll: false,
            passHref: true,
            legacyBehavior: true,
            className: 'flex',
          },
          'Course',
        ),
      )
      for (const name of ROUTER_ONLY) expect(html).not.toContain(name)
      expect(html).toContain('href="/courses/desk?courseId=1"')
      expect(html).toContain('class="flex"')
      expect(html).toContain('Course')
      expect(error).not.toHaveBeenCalled()
    } finally {
      error.mockRestore()
    }
  })

  it('keeps an anchor a shot can follow, and a placeholder for a non-string href', () => {
    expect(renderToStaticMarkup(React.createElement(Link, { href: '/x' }, 'X'))).toBe(
      '<a href="/x">X</a>',
    )
    const objectHref = { pathname: '/x' } as unknown as string
    expect(renderToStaticMarkup(React.createElement(Link, { href: objectHref }, 'X'))).toBe(
      '<a href="#">X</a>',
    )
  })
})
