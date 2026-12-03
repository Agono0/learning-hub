/**
 * The presence privacy settings rendered to static markup (COL-015 UI): three switches, the hidden
 * note, the read-only lock on cursor and block, and both locales.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n'
import {
  DEFAULT_PRESENCE_SETTINGS,
  presenceIsHidden,
  type PresenceSettings,
} from '@learning-hub/core/collaborative'
import { PresencePrivacySettings } from '../src/components/collab/PresencePrivacySettings'

const en = createTranslator('en').t
const ar = createTranslator('ar').t
const noop = () => undefined
const html = (
  settings: PresenceSettings = DEFAULT_PRESENCE_SETTINGS,
  over: { role?: 'write' | 'read'; t?: typeof en } = {},
) =>
  renderToStaticMarkup(
    React.createElement(PresencePrivacySettings, {
      settings,
      onChange: noop,
      role: over.role,
      t: over.t ?? en,
    }),
  )

describe('PresencePrivacySettings', () => {
  it('shows the three switches, all on by default, with the edit promise', () => {
    const out = html()
    expect(out).toContain('Show me in the people list')
    expect(out).toContain('Share my cursor position')
    expect(out).toContain('Share the block I am working in')
    expect(out).toContain('Edits still sync when you hide.')
    expect(out.match(/checked=""/g)).toHaveLength(3)
    expect(out).not.toContain('presence-hidden-note')
  })

  it('says presence is hidden when any switch is off', () => {
    const out = html({ visible: false, cursor: true, block: true })
    expect(out).toContain('data-testid="presence-hidden-note"')
    expect(out).toContain('Your presence is hidden on this page.')
    expect(presenceIsHidden({ visible: true, cursor: false, block: true })).toBe(true)
  })

  it('locks cursor and block on a read-only page and says why', () => {
    const out = html(DEFAULT_PRESENCE_SETTINGS, { role: 'read' })
    expect(out).toContain('data-testid="presence-privacy-readonly"')
    expect(out).toContain('A read-only page never shares your cursor')
    expect(out.match(/disabled=""/g) ?? []).toHaveLength(2)
  })

  it('speaks Arabic without leaving a key on screen', () => {
    const out = html(DEFAULT_PRESENCE_SETTINGS, { t: ar })
    expect(out).toContain('ما يمكن للآخرين رؤيته')
    expect(out).toContain('أظهرني في قائمة الموجودين')
    expect(out).not.toContain('collab.presence.privacy')
  })
})
