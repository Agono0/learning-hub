import { expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ErrorSummary } from '../src/ui/ErrorSummary'
it('renders a labelled focus boundary and safe error links, never raw markup', () => {
  const html = renderToStaticMarkup(
    React.createElement(ErrorSummary, {
      attempt: 1,
      title: '2 errors',
      errors: [
        { fieldId: 'a:b', message: '<fix>' },
        { fieldId: 'two', message: 'اكتب الاسم' },
      ],
    }),
  )
  expect(html).toContain('role="region"')
  expect(html).toContain('tabindex="-1"')
  expect(html).toContain('aria-labelledby=')
  expect(html).toContain('2 errors')
  expect(html).toContain('href="#a%3Ab"')
  expect(html).toContain('&lt;fix&gt;')
})
it('renders nothing without errors', () => {
  expect(
    renderToStaticMarkup(
      React.createElement(ErrorSummary, { attempt: 1, title: '0 errors', errors: [] }),
    ),
  ).toBe('')
})
