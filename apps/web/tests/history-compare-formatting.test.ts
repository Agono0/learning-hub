/**
 * HIS-025 rule 4: whitespace-only and formatting-only changes are grouped and hidden behind a
 * "show formatting" toggle, so they never bury the text edits they came with.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { CompareView, isFormattingOnly } from '../src/components/history/CompareView'
import type { DiffEntry, VersionDiff } from '@learning-hub/core/history/index'

const entry = (over: Partial<DiffEntry>): DiffEntry => ({
  id: 'b1',
  type: 'paragraph',
  before: 'same words',
  after: 'same words',
  ...over,
})

const diff: VersionDiff = {
  added: [],
  removed: [],
  moved: [],
  changed: [
    entry({ id: 'text', before: 'before text', after: 'after text', words: [] }),
    entry({ id: 'styled', formattingOnly: true, before: 'bold me', after: 'bold me' }),
    entry({ id: 'spaced', before: 'two  spaces', after: 'two spaces' }),
  ],
  unchanged: 4,
}

const render = (d: VersionDiff = diff) =>
  renderToStaticMarkup(
    React.createElement(CompareView, { diff: d, fromLabel: 'v1', toLabel: 'v2' }),
  )

describe('CompareView formatting group (HIS-025 rule 4)', () => {
  it('treats a props-only change and a whitespace-only change as formatting', () => {
    expect(isFormattingOnly(entry({ formattingOnly: true }))).toBe(true)
    expect(isFormattingOnly(entry({ before: 'a  b', after: 'a b' }))).toBe(true)
    expect(isFormattingOnly(entry({ before: 'a b', after: 'a c' }))).toBe(false)
  })

  it('counts only real text edits as changed and says how many are formatting only', () => {
    const html = render()
    expect(html).toContain('0 added, 0 removed, 1 changed, 0 moved, 4 unchanged')
    expect(html).toContain('2 blocks changed formatting only')
  })

  it('hides the formatting entries behind a toggle that is off until asked', () => {
    const html = render()
    expect(html).toContain('Show formatting')
    expect(html).toContain('type="checkbox"')
    expect(html).not.toContain('Formatting only (')
    expect(html).not.toContain('bold me')
    expect(html).toContain('after text')
  })

  it('renders no toggle when nothing is formatting only', () => {
    const plain: VersionDiff = { ...diff, changed: [diff.changed[0]!] }
    const html = render(plain)
    expect(html).not.toContain('Show formatting')
    expect(html).toContain('1 changed')
  })
})

describe('CompareView word spans (HIS-025 rule 3)', () => {
  it('marks the added and removed words inside a changed block', () => {
    const withWords: VersionDiff = {
      ...diff,
      changed: [
        entry({
          id: 'text',
          before: 'the quick brown fox',
          after: 'the quick red fox',
          words: [
            { op: 'same', text: 'the quick ' },
            { op: 'remove', text: 'brown' },
            { op: 'add', text: 'red' },
            { op: 'same', text: ' fox' },
          ],
        }),
      ],
    }
    const html = render(withWords)
    // Structure and text, not styling: the classes are the design-law test's question
    // (apps/web/tests/design-laws.test.ts), and pinning them here is how a banned palette
    // pair survived in this file after the law that bans it.
    expect(html).toContain('<ins')
    expect(html).toContain('>red</ins>')
    expect(html).toContain('<del')
    expect(html).toContain('>brown</del>')
    // One marked-up line replaces the plain Before and After pair.
    expect(html).not.toContain('Before: ')
    expect(html).toContain('the quick ')
  })

  it('keeps the plain before and after lines for a block with no word spans', () => {
    const html = render({ ...diff, changed: [entry({ id: 'plain', before: 'old', after: 'new' })] })
    expect(html).toContain('Before: ')
    expect(html).toContain('After: ')
    expect(html).not.toContain('<ins')
  })
})
