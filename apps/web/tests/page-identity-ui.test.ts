import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { IdentityView } from '@/components/pages/PageIdentityPanel'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { copy } from './support/copy'
const en = createTranslator('en').t

const render = (page: { id: string; icon: string | null; cover: Record<string, unknown> | null }) =>
  renderToStaticMarkup(
    React.createElement(IdentityView, {
      page,
      onPickIcon: () => {},
      onPickCover: () => {},
      locale: 'en',
    }),
  )

describe('page identity view', () => {
  it('offers the icon choices, the none action and the character hint', () => {
    const html = render({ id: 'p1', icon: null, cover: null })
    expect(html).toContain('📄')
    expect(html).toContain('No icon')
    expect(html).toContain(copy('identity.icon.hint', { max: 16 }))
  })

  it('marks the current icon as pressed', () => {
    const html = render({ id: 'p1', icon: '🎯', cover: null })
    expect(html).toMatch(/aria-pressed="true"[^>]*>🎯/)
  })

  it('offers the named covers and marks the current one', () => {
    const html = render({ id: 'p1', icon: null, cover: { kind: 'gradient', value: 'mint' } })
    expect(html).toContain('dawn')
    expect(html).toContain('night')
    expect(html).toMatch(/aria-pressed="true"[^>]*>\s*<span[^>]*>mint/)
  })

  it('says when a stored cover could not be read', () => {
    const html = render({ id: 'p1', icon: null, cover: { kind: 'gradient', value: 'gone' } })
    expect(html).toContain(en('identity.cover.unreadable'))
  })

  it('shows the stable accent for the page', () => {
    const html = render({ id: 'page-abc', icon: null, cover: null })
    expect(html).toContain('Accent')
  })
})
