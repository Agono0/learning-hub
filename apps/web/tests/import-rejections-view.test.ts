/**
 * ImportRejections view (spec 17.70, IRS-001 rule 8): the reasons an import dropped cards are shown with
 * their file positions, and "and N more" appears only when the server said there were more.
 */
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ImportRejections } from '../src/components/ImportRejections'
import { copy } from './support/copy'

const view = (props: Parameters<typeof ImportRejections>[0]) =>
  renderToStaticMarkup(createElement(ImportRejections, props))

describe('ImportRejections', () => {
  it('lists each refusal with its position and the validator’s own words', () => {
    const html = view({
      rejections: [
        { index: 2, reason: 'front: Required' },
        { index: 4, reason: 'text: Required' },
      ],
      title: 'Why cards were not imported',
      moreLabel: 'and 3 more not shown',
    })
    expect(html).toContain('Why cards were not imported')
    expect(html).toContain('front: Required')
    expect(html).toContain('text: Required')
    expect(html).toContain('>2<')
    expect(html).toContain('>4<')
    // Nothing truncated, so the "more" line must not appear.
    expect(html).not.toContain('and 3 more')
  })

  it('says how many were not shown only when the server truncated the list', () => {
    const html = view({
      rejections: [{ index: 1, reason: 'front: Required' }],
      truncated: true,
      total: 25,
      title: 'Why cards were not imported',
      moreLabel: copy('l6.importRejections.more', { n: 24 }),
    })
    expect(html).toContain(copy('l6.importRejections.more', { n: 24 }))
  })

  it('words a coded refusal from the labels the caller supplies', () => {
    const html = view({
      rejections: [{ index: 1, reason: 'front: Required', codes: ['too_small'], path: 'front' }],
      title: 'Why cards were not imported',
      moreLabel: 'm',
      reasonFieldLabel: (field) => `field ${field} is wrong`,
      reasonWholeLabel: 'wrong shape',
    })
    // The reader gets the caller's wording, not the validator's English sentence.
    expect(html).toContain('field front is wrong')
    expect(html).not.toContain('front: Required')
  })

  it('renders nothing when no card was refused', () => {
    expect(view({ rejections: [], title: 't', moreLabel: 'm' })).toBe('')
  })
})
