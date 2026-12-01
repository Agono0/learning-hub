/** An Arabic lesson inside an English interface (LMS-186). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ContentBlock, ContentText } from '../src/components/ContentText'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

const arabic = 'الدرس الأول: مقدمة في الرسم'

describe('ContentText', () => {
  it('renders an Arabic lesson right to left with the text unchanged', () => {
    const out = html(React.createElement(ContentText, { text: arabic, testId: 'lesson' }))
    expect(out).toContain('dir="rtl"')
    expect(out).toContain(arabic)
    // Nothing is added to or taken from the author's text.
    expect(out).toContain(`>${arabic}<`)
  })

  it('keeps an English paragraph left to right inside an Arabic course', () => {
    const out = html(
      React.createElement(ContentText, { text: 'A Latin sentence', courseLanguage: 'ar' }),
    )
    expect(out).toContain('dir="ltr"')
  })

  it('uses logical alignment so the block mirrors with the interface', () => {
    const out = html(React.createElement(ContentBlock, { text: arabic, children: 'child' }))
    expect(out).toContain('text-start')
    expect(out).not.toContain('text-left')
    expect(out).toContain('dir="rtl"')
  })
})
