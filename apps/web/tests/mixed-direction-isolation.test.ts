/**
 * S63: a value whose direction is not known at build time gets an isolating element, and text that is
 * always English gets an explicit LTR block, so punctuation stays at its own end inside an Arabic page.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { Bidi, Callout, LtrBlock } from '../src/ui'
import { TonightConsolidationPanel } from '../src/components/TonightConsolidationPanel'

const root = join(__dirname, '..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')

describe('Bidi', () => {
  it('isolates an unknown-direction value with bdi and dir=auto', () => {
    const html = renderToStaticMarkup(
      React.createElement('p', null, 'x ', React.createElement(Bidi, null, 'Advisory text.')),
    )
    expect(html).toContain('<bdi dir="auto">Advisory text.</bdi>')
  })
  it('never forces a direction on the value', () => {
    const html = renderToStaticMarkup(React.createElement(Bidi, null, 'مرحبا.'))
    expect(html).not.toMatch(/dir="(ltr|rtl)"/)
  })
  it('a Callout body that holds a service error is isolated', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Callout,
        { tone: 'danger', title: 'T' },
        React.createElement(Bidi, null, 'Network request failed.'),
      ),
    )
    expect(html).toMatch(/<bdi dir="auto">Network request failed\.<\/bdi>/)
  })
})

describe('LtrBlock', () => {
  it('is an explicit LTR block with logical start alignment', () => {
    const html = renderToStaticMarkup(React.createElement(LtrBlock, null, 'Always English.'))
    expect(html).toMatch(/<div dir="ltr" class="[^"]*text-start[^"]*">Always English\.<\/div>/)
    expect(html).not.toContain('text-left')
  })
})

describe('English-only engine surfaces', () => {
  it('the tonight panel body is one LTR block', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        QueryClientProvider,
        { client: new QueryClient() },
        React.createElement(TonightConsolidationPanel),
      ),
    )
    expect(html).toMatch(/<section class="panel space-y-3" dir="ltr">/)
    expect(html).toContain('No plan built yet')
  })
  it('the formula, ratio, signed-value and slash-chip sites are isolated in source', () => {
    expect(read('src/ui/PeerInstructionHUD.tsx')).toMatch(/<p dir="ltr"[^>]*>\s*\(post - pre\)/)
    expect(read('src/ui/InformationGapHUD.tsx')).toMatch(
      /<bdi dir="ltr">\s*\{metrics\.cluesRevealedCount\} \/ \{metrics\.totalAvailableClues\}\s*<\/bdi>/,
    )
    expect(read('src/ui/AdaptiveExamHUD.tsx')).toMatch(/<bdi dir="ltr">\s*\{currentTheta > 0/)
    expect(read('src/ui/SkillsHUD.tsx')).toMatch(
      /<bdi dir="ltr">\/\{lastResult\.suggestedNextSkill\}<\/bdi>/,
    )
    expect(read('app/pretest/page.tsx')).toMatch(/<p dir="ltr"[^>]*>\s*Protocol:/)
  })
})
