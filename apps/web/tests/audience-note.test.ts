/** Audience notes (SET-007): the row says who a change affects, in both languages. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import { createTranslator } from '@learning-hub/core/i18n'
import { AudienceNoteView } from '../src/components/settings/AudienceNote'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const { t } = createTranslator('en')
const { t: tAr } = createTranslator('ar')

describe('a row without a note', () => {
  it('renders nothing at all, not an empty line', () => {
    expect(html(React.createElement(AudienceNoteView, { t }))).toBe('')
    expect(SETTINGS_REGISTRY.get('appearance.font-scale')?.audienceNote).toBeUndefined()
  })
})

describe('a row with a note', () => {
  it('renders the sentence the registry points at', () => {
    const key = 'settings.privacy.networkBlocked.audienceNote'
    const out = html(React.createElement(AudienceNoteView, { noteKey: key, t }))
    expect(out).toContain(t(key))
    expect(out).toContain(`data-audience-note="${key}"`)
  })

  it('reads as English in English and Arabic in Arabic', () => {
    const key = 'settings.privacy.networkBlocked.audienceNote'
    const en = t(key)
    const ar = tAr(key)
    expect(en).not.toBe(ar)
    expect(html(React.createElement(AudienceNoteView, { noteKey: key, t: tAr }))).toContain(ar)
  })
})

describe('the tagged rows', () => {
  it('name the people affected, not just "others can see this"', () => {
    for (const id of ['language.numerals', 'privacy.network.blocked']) {
      const key = SETTINGS_REGISTRY.get(id)?.audienceNote as string
      expect(key, id).toBeTruthy()
      for (const tr of [t, tAr]) {
        const sentence = tr(key)
        expect(sentence.length).toBeGreaterThan(20)
        expect(html(React.createElement(AudienceNoteView, { noteKey: key, t: tr }))).toContain(
          sentence,
        )
      }
    }
  })
})
