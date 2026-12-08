/**
 * Fourteen catalog keys that existed in both locales and still painted as keys.
 *
 * Each of the three surfaces below read its label out of an object field -
 * `t(tierColors.label)`, `t(PHASE_CONFIG[phase].label)`, `t(exact[s])` - which
 * `gen-surface-catalogs` cannot resolve. The key was therefore never written into
 * the surface's subset, and the fallback chain ended at the key, so an Arabic
 * reader saw `s54.cardiac.tier-high` where the tier name belongs. Nothing failed:
 * the key was present, the catalog was complete, and only the subset was short.
 *
 * The fix is a flat map bound to a KEY name at the call site, which the generator
 * does read. This test holds both halves: the keys are in the committed subset the
 * component imports, and their Arabic is Arabic.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ar as s54Ar } from '@learning-hub/core/i18n/catalogs/lanes/s54-hud-keys.ar'
import { en as s54En } from '@learning-hub/core/i18n/catalogs/lanes/s54-hud-keys'
import { ar as s57Ar } from '@learning-hub/core/i18n/catalogs/lanes/s57-hud-keys.ar'
import { en as s57En } from '@learning-hub/core/i18n/catalogs/lanes/s57-hud-keys'
import { ar as s4nAr } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios.ar'
import { en as s4nEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path: string) => readFileSync(join(WEB, '..', '..', path), 'utf8')

const CASES: Array<{
  subset: string
  file: string
  keys: string[]
  ar: Record<string, string>
  en: Record<string, string>
  calls: string[]
}> = [
  {
    subset: 'apps/web/src/ui/lane-catalogs/subsets/src-ui--s54-hud-keys.ts',
    file: 'apps/web/src/ui/CardiacCoherenceHUD.tsx',
    keys: [
      's54.cardiac.tier-high',
      's54.cardiac.tier-moderate',
      's54.cardiac.tier-low',
      's54.cardiac.autonomic-sympathetic',
      's54.cardiac.autonomic-balanced',
      's54.cardiac.autonomic-parasympathetic',
      's54.cardiac.autonomic-fatigued',
    ],
    ar: s54Ar,
    en: s54En,
    calls: ['t(TIER_LABEL_KEYS[coherenceTier])', 't(AUTONOMIC_LABEL_KEYS[autonomicState])'],
  },
  {
    subset: 'apps/web/src/ui/lane-catalogs/subsets/src-ui--s57-hud-keys.ts',
    file: 'apps/web/src/ui/SelfRegulatedLearningHUD.tsx',
    keys: [
      's57.srlhud.01',
      's57.srlhud.02',
      's57.srlhud.03',
      's57.srlhud.04',
      's57.srlhud.05',
      's57.srlhud.06',
    ],
    ar: s57Ar,
    en: s57En,
    calls: ['t(PHASE_LABEL_KEYS[phase])', 't(PHASE_LABEL_KEYS[activePhase])'],
  },
  {
    subset: 'apps/web/src/ui/lane-catalogs/subsets/src-components--s4-ar-studios.ts',
    file: 'apps/web/src/components/DynamicAssessmentStudio.tsx',
    keys: ['s4n.a11y.correct'],
    ar: s4nAr,
    en: s4nEn,
    calls: ['t(EXACT_KEYS[s])'],
  },
]

describe('keys that were painting as keys', () => {
  for (const c of CASES) {
    it(`${c.file}: every key is in the surface subset`, () => {
      const subset = read(c.subset)
      for (const key of c.keys) expect(subset, key).toContain(`"${key}"`)
    })

    it(`${c.file}: the label resolves through a literal key map`, () => {
      const src = read(c.file)
      for (const call of c.calls) expect(src, call).toContain(call)
      expect(src).toMatch(/_KEYS/)
    })

    it(`${c.file}: the Arabic for each key is Arabic, not the English`, () => {
      for (const key of c.keys) {
        expect(c.ar[key], key).toBeDefined()
        expect(c.ar[key], key).not.toBe(c.en[key])
        expect(c.ar[key], key).toMatch(/[\u0600-\u06FF]/)
      }
    })
  }
})
