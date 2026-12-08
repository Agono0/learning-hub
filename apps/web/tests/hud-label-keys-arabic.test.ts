/**
 * The HUD words that were in both locales and painted as keys.
 *
 * Ten components and the vault read their label out of an object field -
 * `t(config.label)`, `t(bandMeta[x].label)`, `t(info.name)`, `t(revealError)` - which
 * `gen-surface-catalogs` cannot resolve. The key was therefore never written into the
 * surface's subset, and the fallback chain ended at the key, so an Arabic reader saw
 * `s54.cps.tier-ballistic` where the tier name belongs. Nothing failed: the catalog was
 * complete and only the subset was short.
 *
 * Each call site now resolves through a flat map bound to a `*_KEYS` name, which the
 * generator does read, and the subsets are regenerated rather than edited. This test
 * holds both halves: the keys are in the committed subset the surface imports, and
 * their Arabic is Arabic.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ar as s54Ar } from '@learning-hub/core/i18n/catalogs/lanes/s54-hud-keys.ar'
import { en as s54En } from '@learning-hub/core/i18n/catalogs/lanes/s54-hud-keys'
import { ar as s57Ar } from '@learning-hub/core/i18n/catalogs/lanes/s57-hud-keys.ar'
import { en as s57En } from '@learning-hub/core/i18n/catalogs/lanes/s57-hud-keys'
import { ar as vaultAr } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault.ar'
import { en as vaultEn } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path: string) => readFileSync(join(WEB, '..', '..', path), 'utf8')
const ARABIC = /[\u0600-\u06FF]/

type Case = {
  file: string
  subset: string
  ar: Record<string, string>
  en: Record<string, string>
  keys: string[]
}

const CASES: Case[] = [
  {
    file: 'apps/web/src/ui/CognitiveFlexibilityHUD.tsx',
    subset: 'apps/web/src/ui/lane-catalogs/subsets/src-ui--s54-hud-keys.ts',
    ar: s54Ar,
    en: s54En,
    keys: [
      's54.flexibility.hat-black',
      's54.flexibility.hat-blue',
      's54.flexibility.hat-green',
      's54.flexibility.hat-red',
      's54.flexibility.hat-white',
      's54.flexibility.hat-yellow',
      's54.flexibility.lens-ecological',
      's54.flexibility.lens-ecological-desc',
      's54.flexibility.lens-ethical',
      's54.flexibility.lens-ethical-desc',
      's54.flexibility.lens-mechanistic',
      's54.flexibility.lens-mechanistic-desc',
      's54.flexibility.lens-socio-economic',
      's54.flexibility.lens-socio-economic-desc',
    ],
  },
  {
    file: 'apps/web/src/ui/ComplexProblemSolvingHUD.tsx',
    subset: 'apps/web/src/ui/lane-catalogs/subsets/src-ui--s54-hud-keys.ts',
    ar: s54Ar,
    en: s54En,
    keys: [
      's54.cps.tier-ballistic',
      's54.cps.tier-ballistic-desc',
      's54.cps.tier-coordinator',
      's54.cps.tier-coordinator-desc',
      's54.cps.tier-firefighter',
      's54.cps.tier-firefighter-desc',
      's54.cps.tier-governor',
      's54.cps.tier-governor-desc',
    ],
  },
  {
    file: 'apps/web/src/ui/CognitiveApprenticeshipHUD.tsx',
    subset: 'apps/web/src/ui/lane-catalogs/subsets/src-ui--s54-hud-keys.ts',
    ar: s54Ar,
    en: s54En,
    keys: [
      's54.apprenticeship.participation-autonomous',
      's54.apprenticeship.participation-autonomous-desc',
      's54.apprenticeship.participation-guided',
      's54.apprenticeship.participation-guided-desc',
      's54.apprenticeship.participation-master',
      's54.apprenticeship.participation-master-desc',
      's54.apprenticeship.participation-peripheral',
      's54.apprenticeship.participation-peripheral-desc',
      's54.apprenticeship.stage-articulation',
      's54.apprenticeship.stage-articulation-desc',
      's54.apprenticeship.stage-coaching',
      's54.apprenticeship.stage-coaching-desc',
      's54.apprenticeship.stage-exploration',
      's54.apprenticeship.stage-exploration-desc',
      's54.apprenticeship.stage-modeling',
      's54.apprenticeship.stage-modeling-desc',
      's54.apprenticeship.stage-reflection',
      's54.apprenticeship.stage-reflection-desc',
      's54.apprenticeship.stage-scaffolding',
      's54.apprenticeship.stage-scaffolding-desc',
    ],
  },
  {
    file: 'apps/web/src/ui/InquiryHUD.tsx',
    subset: 'apps/web/src/ui/lane-catalogs/subsets/src-ui--s57-hud-keys.ts',
    ar: s57Ar,
    en: s57En,
    keys: ['s57.inquiryhud.01', 's57.inquiryhud.03', 's57.inquiryhud.05', 's57.inquiryhud.07'],
  },
  {
    file: 'apps/web/src/ui/ReciprocalTeachingHUD.tsx',
    subset: 'apps/web/src/ui/lane-catalogs/subsets/src-ui--s57-hud-keys.ts',
    ar: s57Ar,
    en: s57En,
    keys: [
      's57.reciprocalhud.01',
      's57.reciprocalhud.03',
      's57.reciprocalhud.05',
      's57.reciprocalhud.07',
    ],
  },
  {
    file: 'apps/web/src/ui/ToulminArgumentHUD.tsx',
    subset: 'apps/web/src/ui/lane-catalogs/subsets/src-ui--s57-hud-keys.ts',
    ar: s57Ar,
    en: s57En,
    keys: [
      's57.toulminhud.01',
      's57.toulminhud.02',
      's57.toulminhud.03',
      's57.toulminhud.04',
      's57.toulminhud.05',
      's57.toulminhud.06',
      's57.toulminhud.07',
      's57.toulminhud.08',
      's57.toulminhud.09',
      's57.toulminhud.10',
      's57.toulminhud.11',
      's57.toulminhud.12',
    ],
  },
  {
    file: 'apps/web/src/ui/SkillsHUD.tsx',
    subset: 'apps/web/src/ui/lane-catalogs/subsets/src-ui--s57-hud-keys.ts',
    ar: s57Ar,
    en: s57En,
    keys: [
      's57.skillshud.01',
      's57.skillshud.02',
      's57.skillshud.03',
      's57.skillshud.04',
      's57.skillshud.05',
    ],
  },
  {
    file: 'apps/web/src/ui/SelfRegulatedLearningHUD.tsx',
    subset: 'apps/web/src/ui/lane-catalogs/subsets/src-ui--s57-hud-keys.ts',
    ar: s57Ar,
    en: s57En,
    keys: [
      's57.srlhud.01',
      's57.srlhud.02',
      's57.srlhud.03',
      's57.srlhud.04',
      's57.srlhud.05',
      's57.srlhud.06',
      's57.srlhud.07',
      's57.srlhud.08',
      's57.srlhud.09',
      's57.srlhud.10',
      's57.srlhud.11',
      's57.srlhud.12',
      's57.srlhud.13',
      's57.srlhud.14',
    ],
  },
  {
    file: 'apps/web/src/ui/SpatialLocusHUD.tsx',
    subset: 'apps/web/src/ui/lane-catalogs/subsets/src-ui--s57-hud-keys.ts',
    ar: s57Ar,
    en: s57En,
    keys: ['s57.spatiallocushud.01', 's57.spatiallocushud.02', 's57.spatiallocushud.03'],
  },
  {
    file: 'apps/web/src/ui/SelfExplanationHUD.tsx',
    subset: 'apps/web/src/ui/lane-catalogs/subsets/src-ui--s57-hud-keys.ts',
    ar: s57Ar,
    en: s57En,
    keys: [
      's57.selfexplanationhud.01',
      's57.selfexplanationhud.02',
      's57.selfexplanationhud.03',
      's57.selfexplanationhud.04',
      's57.selfexplanationhud.05',
      's57.selfexplanationhud.06',
      's57.selfexplanationhud.07',
      's57.selfexplanationhud.08',
    ],
  },
]

const VAULT: Case = {
  file: 'apps/web/src/components/PrivateVaultStudio.tsx',
  subset: 'apps/web/src/ui/lane-catalogs/subsets/src-components--l5-security-vault.ts',
  ar: vaultAr,
  en: vaultEn,
  keys: [
    'secrets.error.exists',
    'secrets.error.locked',
    'secrets.error.mismatch',
    'secrets.error.notFound',
    'secrets.error.short',
    'secrets.error.titleEmpty',
    'secrets.error.tooLong',
    'secrets.error.tooMany',
    'secrets.lock.background',
    'secrets.lock.idle',
    'secrets.lock.manual',
  ],
}

describe.each([...CASES, VAULT])('$file', (c) => {
  it('is in the surface subset the file imports', () => {
    const subset = read(c.subset)
    for (const key of c.keys) expect(subset, key).toContain(`"${key}"`)
  })

  it('has Arabic for every key, and it is not the English', () => {
    for (const key of c.keys) {
      expect(c.ar[key], key).toBeTruthy()
      expect(c.en[key], key).toBeTruthy()
      expect(c.ar[key], key).not.toBe(c.en[key])
      expect(c.ar[key], key).toMatch(ARABIC)
    }
  })

  it('resolves through a literal key map, not an object field', () => {
    const src = read(c.file)
    // Comments in these files quote the old shape, so the check runs on code only.
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')
    expect(code).toMatch(/_KEYS\[/)
    expect(code).not.toMatch(/t\(\w+\.(label|desc|name|title|hint|description)\)/)
  })
})
