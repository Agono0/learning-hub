import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { checkPageA11y } from '@learning-hub/core/a11y/page-rules'
import { A11yView } from '@/components/pages/A11yPanel'
import { createTranslator } from '@learning-hub/core/i18n/index'
const en = createTranslator('en').t

const render = (markdown: string, onJump?: (blockId: string) => void) =>
  renderToStaticMarkup(
    React.createElement(A11yView, { report: checkPageA11y({ markdown }), onJump }),
  )

describe('accessibility panel', () => {
  it('says a clean page is clean', () => {
    expect(render('# Title\n\n![A cat](cat.png)')).toContain(
      'No accessibility problems found on this page.',
    )
  })

  it('groups findings by rule with the rule name and a count', () => {
    const html = render('![](a.png)\n\n![](b.png)')
    expect(html).toContain('Image without alt text (2)')
    expect(html).toContain('2 findings')
  })

  it('offers a jump to the block id, and none when the block has no id', () => {
    const id = 'A1'.repeat(13)
    expect(render(`![](a.png) ^${id}`, () => {})).toContain(`Go to the block ${id}`)
    expect(render('![](a.png)', () => {})).not.toContain('Go to the block')
  })

  it('says the list is advisory and nothing blocks saving', () => {
    expect(render('![](a.png)')).toContain(en('a11y.panel.hint'))
  })
})
