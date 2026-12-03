/**
 * The import preview panel (spec 17.70, IRS-003).
 *
 * The cases that matter for a preview: it says what will happen in the future tense, it names the deck
 * that will be created, it shows the cards in the file's order, it keeps Import disabled until the
 * preview exists, and it names an image-only card by its type rather than inventing a front.
 */
import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ImportPreview } from '../src/components/ImportPreview'
import { createTranslator } from '@learning-hub/core/i18n/index'
const en = createTranslator('en').t

const base = {
  fileName: 'biology.apkg',
  deckName: 'Biology (import 2)',
  headline: 'Will import 118 cards',
  warning: null as string | null,
  rejections: undefined as { index: number; reason: string }[] | undefined,
  samples: [
    { type: 'basic', front: 'capital of France' },
    { type: 'occlusion', front: '' },
  ],
  confirmLabel: 'import',
  cancelLabel: 'cancel',
  onConfirm: () => {},
  onCancel: () => {},
}

const html = (over: Partial<typeof base> & { busy?: boolean; importing?: boolean } = {}) =>
  renderToStaticMarkup(createElement(ImportPreview, { ...base, ...over }))

describe('ImportPreview', () => {
  it('says what will happen, in the future tense, and names the new deck', () => {
    const out = html()
    expect(out).toContain('Will import 118 cards')
    const newDeck = en('l6.importPreview.newDeck', { name: 'Biology (import 2)' })
    expect(out).toContain(newDeck.split('Biology (import 2)')[0].trim())
    expect(out).toContain('Biology (import 2)')
    expect(out).not.toContain('Imported 118')
  })

  it('lists the sample cards in order and names an image-only card by its type', () => {
    const out = html()
    expect(out.indexOf('capital of France')).toBeLessThan(out.indexOf('occlusion card'))
    expect(out).not.toContain('undefined')
  })

  it('keeps Import disabled until the preview has loaded', () => {
    expect(html({ busy: true })).toMatch(/<button[^>]*disabled[^>]*>import<\/button>/)
    expect(html({ busy: false })).not.toMatch(/<button[^>]*disabled[^>]*>import<\/button>/)
  })

  it('shows the warning when the file would lose cards, and nothing when it would not', () => {
    expect(html()).not.toContain('will be skipped')
    expect(
      html({ warning: '2 cards will be skipped because they do not pass validation.' }),
    ).toContain('2 cards will be skipped')
  })

  it('lists the reasons a card would be refused when the server sent them', () => {
    const out = html({ rejections: [{ index: 4, reason: 'front is required' }] })
    expect(out).toContain('Why cards would be refused')
    expect(out).toContain('front is required')
  })
})
