/** Ids such as procedural_lapse or teleological_ethical reach readers only through catalog labels. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios.ar'

const src = (name: string) => readFileSync(join(__dirname, '../src/components', name), 'utf8')

const HATS = ['white_hat', 'red_hat', 'black_hat', 'yellow_hat', 'green_hat', 'blue_hat']
const LENSES = [
  'mechanistic_technical',
  'socio_economic',
  'ecological_systemic',
  'teleological_ethical',
]
const BUGS = ['misconception', 'procedural_lapse', 'boundary_oversight', 'attentional_slip']
const TIERS = ['foundational', 'intermediate', 'advanced', 'frontier_stretch']
const KEYS = [
  ...HATS.map((h) => `s4q.hat.${h}`),
  ...LENSES.map((l) => `s4q.lens.${l}`),
  ...BUGS.map((b) => `s4q.dp.bug.${b}`),
  ...TIERS.map((t) => `s4q.dp.tier.${t}`),
  's4q.cf.lensAngle',
  's4q.cf.analysisHeading',
  's4q.dp.impasseBadge',
  's4q.dp.toast.flawless',
  's4q.dp.toast.impasse',
  's4q.dp.toast.error',
  's4q.dp.toast.repaired',
  's4q.dp.toast.reset',
  's4q.dp.toast.copied',
]

describe('flexibility and deliberate-practice labels', () => {
  it.each(KEYS)('%s has an English and an Arabic label', (key) => {
    expect(en[key]).toBeTruthy()
    expect(ar[key]).toMatch(/[\u0600-\u06FF]/)
  })

  it('every lens id the engine emits has a label key', () => {
    const engine = readFileSync(
      join(__dirname, '../../../packages/core/src/flexibility/cognitive-flexibility-engine.ts'),
      'utf8',
    )
    for (const lens of LENSES) expect(engine).toContain(`'${lens}'`)
    expect(en['s4q.lens.ethical_teleological']).toBeUndefined()
  })

  it.each(['CognitiveFlexibilityStudio.tsx', 'DeliberatePracticeStudio.tsx'])(
    '%s never prints an id through replace("_", " ")',
    (file) => {
      expect(src(file)).not.toMatch(/\.replace\('_', ' '\)/)
    },
  )

  it('the deliberate toasts go through the translator', () => {
    const s = src('DeliberatePracticeStudio.tsx')
    expect(s).not.toMatch(/triggerToast\(\s*['`]/)
  })

  it('the lens angle heading uses the lens label, not the id', () => {
    expect(src('CognitiveFlexibilityStudio.tsx')).not.toContain('Systemic Lens Angle (')
  })
})
