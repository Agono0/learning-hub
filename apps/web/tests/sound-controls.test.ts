/** Sound controls (AMB-4500): the cues the lifecycle plays can be changed by the person hearing them. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import { createTranslator } from '@learning-hub/core/i18n'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { SoundControlsView } from '../src/components/settings/SoundControls'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const { t } = createTranslator('en')
const { t: tAr } = createTranslator('ar')

const view = (values: Record<string, boolean | number>, locale = 'en', tr = t) =>
  React.createElement(SoundControlsView, { values, locale, t: tr, onChange: () => {} })

const DEFAULTS = {
  'focus.cue.start': true,
  'focus.cue.end': true,
  'focus.cue.milestone': false,
  'focus.cue.milestone-minutes': 15,
  'focus.cue.volume': 0.4,
}

describe('the sound controls block', () => {
  it('renders the three cue switches with their stored values', () => {
    const out = html(view(DEFAULTS))
    expect(out.match(/role="switch"/g)?.length).toBe(3)
    expect(out.match(/aria-checked="true"/g)?.length).toBe(2)
    expect(out.match(/aria-checked="false"/g)?.length).toBe(1)
  })

  it('shows the volume as a percentage, not a raw 0.4', () => {
    const out = html(view(DEFAULTS))
    expect(out).toContain('40%')
    expect(out).not.toContain('>0.4<')
    expect(out).toContain('type="range"')
  })

  it('formats the percentage through the app formatter, with Arabic punctuation', () => {
    // The digits follow the numerals setting, not the locale alone, so the
    // assertion is that the value went through formatNumber and the percent
    // sign is the Arabic one. Pinning Arabic-Indic digits here would test a
    // different setting than this block owns.
    const out = html(view(DEFAULTS, 'ar', tAr))
    expect(out).toContain(formatNumber(40, 'ar'))
    expect(out).toContain('٪')
  })

  it('shows the milestone spacing only when the milestone cue is on', () => {
    expect(html(view(DEFAULTS))).not.toContain('type="number"')
    const on = html(view({ ...DEFAULTS, 'focus.cue.milestone': true }))
    expect(on).toContain('type="number"')
    expect(on).toContain('value="15"')
  })

  it('carries the registry label for every row it renders', () => {
    const out = html(view({ ...DEFAULTS, 'focus.cue.milestone': true }))
    for (const id of [
      'focus.cue.start',
      'focus.cue.end',
      'focus.cue.milestone',
      'focus.cue.milestone-minutes',
      'focus.cue.volume',
    ]) {
      expect(out, id).toContain(t(SETTINGS_REGISTRY.get(id)!.labelKey))
    }
  })
})
