/** Shared space controls (AMB-2200, SET-007): a privacy control a person can turn on. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import { createTranslator } from '@learning-hub/core/i18n'
import { SharedSpaceView } from '../src/components/settings/SharedSpace'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const { t } = createTranslator('en')
const { t: tAr } = createTranslator('ar')

describe('the shared space block', () => {
  it('renders both switches, off by default', () => {
    const out = html(React.createElement(SharedSpaceView, { values: {}, t, onChange: () => {} }))
    expect(out.match(/role="switch"/g)?.length).toBe(2)
    expect(out.match(/aria-checked="false"/g)?.length).toBe(2)
    expect(out).toContain(t('settings.shared.heading'))
  })

  it('reflects stored values', () => {
    const out = html(
      React.createElement(SharedSpaceView, {
        values: { 'focus.shared.enabled': true, 'focus.shared.hide-title': true },
        t,
        onChange: () => {},
      }),
    )
    expect(out.match(/aria-checked="true"/g)?.length).toBe(2)
  })

  it('names who is affected, with a different sentence per switch', () => {
    const enabledKey = SETTINGS_REGISTRY.get('focus.shared.enabled')?.audienceNote as string
    const titleKey = SETTINGS_REGISTRY.get('focus.shared.hide-title')?.audienceNote as string
    expect(enabledKey).toBeTruthy()
    expect(titleKey).toBeTruthy()
    for (const tr of [t, tAr]) {
      expect(tr(enabledKey)).not.toBe(tr(titleKey))
      const out = html(
        React.createElement(SharedSpaceView, { values: {}, t: tr, onChange: () => {} }),
      )
      expect(out).toContain(tr(enabledKey))
      expect(out).toContain(tr(titleKey))
    }
  })

  it('is built from the two registry rows, with their own labels', () => {
    const out = html(React.createElement(SharedSpaceView, { values: {}, t, onChange: () => {} }))
    expect(out).toContain(t(SETTINGS_REGISTRY.get('focus.shared.enabled')!.labelKey))
    expect(out).toContain(t(SETTINGS_REGISTRY.get('focus.shared.hide-title')!.labelKey))
  })
})
