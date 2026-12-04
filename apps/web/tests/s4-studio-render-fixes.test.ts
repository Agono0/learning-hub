import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CANONICAL_CONTRASTING_SETS } from '@learning-hub/core/contrasting'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/s4-studio-labels'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/s4-studio-labels.ar'
import { dimensionLabel, humanizeId, parameterLabel } from '../src/lib/contrasting-labels'
import { ContrastingCasesStudio } from '../src/components/ContrastingCasesStudio'
import { DeliberatePracticeStudio } from '../src/components/DeliberatePracticeStudio'

const identity = (k: string) => k

describe('S4 studio render fixes', () => {
  it('has a label in both locales for every contrasting dimension and parameter key', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
    for (const set of CANONICAL_CONTRASTING_SETS) {
      for (const d of set.dimensions) expect(en[`s4.contrasting.dim.${d.id}`]).toBeTruthy()
      for (const v of set.variants)
        for (const k of Object.keys(v.numericalParameters))
          expect(en[`s4.contrasting.param.${k}`]).toBeTruthy()
    }
  })
  it('never falls back to a raw id', () => {
    expect(humanizeId('dim-mass-vol-ratio')).toBe('Mass vol ratio')
    expect(parameterLabel(identity, 'volume_cm3')).toBe('Volume cm3')
    expect(dimensionLabel(identity, 'dim-mass-vol-ratio', 'Mass-to-Volume Ratio')).toBe(
      'Mass-to-Volume Ratio',
    )
  })
  it('contrasting studio does not print raw parameter keys', () => {
    const html = renderToString(React.createElement(ContrastingCasesStudio))
    expect(html).not.toContain('mass_g')
    expect(html).not.toContain('volume_cm3')
    expect(html).not.toContain('dim-mass-vol-ratio')
  })
  it('deliberate studio does not repeat the page title', () => {
    const html = renderToString(React.createElement(DeliberatePracticeStudio))
    expect(html).not.toContain('Progressive Error Recovery Studio')
  })
})
