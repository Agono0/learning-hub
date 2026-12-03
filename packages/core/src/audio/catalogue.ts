/**
 * Sound catalogue rules (spec 08 file 09, AMB-952).
 *
 * One entry per sound, synthesized or sampled, so the picker has a single
 * source. This module holds the entry shape, the validation the build runs and
 * the search the picker uses; the entries themselves are data the caller
 * supplies, so a new generator without an entry is caught instead of shipped.
 */

import { MAX_GENERATOR_NODES, type SoundFamily } from './generators/types'

/**
 * Rule 1: the families a sound can belong to. The generator families come from
 * `generators/types` and are extended with `mechanical` here, so there is one
 * definition of the first four and no second source to drift.
 */
export const CATALOGUE_FAMILIES = [
  'noise',
  'weather',
  'place',
  'tonal',
  'mechanical',
] as const satisfies readonly (SoundFamily | 'mechanical')[]
export type CatalogueFamily = (typeof CATALOGUE_FAMILIES)[number]

/** Rule 4: the cost hint, mapped to the node budget in AMB-101. */
export const SOUND_COSTS = ['low', 'medium', 'high'] as const
export type SoundCost = (typeof SOUND_COSTS)[number]

/**
 * Rule 4: the node budget each cost hint stands for, capped by the generator
 * ceiling so a "high" sound is still allowed by AMB-101.
 */
export const COST_NODE_BUDGET: Record<SoundCost, number> = {
  low: 10,
  medium: 24,
  high: MAX_GENERATOR_NODES,
}

export interface CatalogueEntry {
  id: string
  nameEn: string
  nameAr: string
  family: CatalogueFamily
  description: string
  cost: SoundCost
  /** Rule 1: whether the sound needs headphones to be worth hearing. */
  headphoneHint: boolean
  /** Rule 5: required for a sampled sound, absent for a synthesized one. */
  licenseRef?: string
  /** True when the sound is a sample rather than a generator. */
  sampled?: boolean
}

export type CatalogueProblem =
  | { id: string; problem: 'missing-name-ar' | 'missing-name-en' | 'missing-description' }
  | { id: string; problem: 'duplicate-name'; language: 'en' | 'ar'; name: string }
  | { id: string; problem: 'sample-without-license' }

/**
 * Rules 1, 5 and 7: what the build refuses. A missing Arabic name, a missing
 * description, a sampled sound with no license reference and two sounds sharing
 * a name in the same language all come back here instead of shipping.
 */
export function validateCatalogue(entries: readonly CatalogueEntry[]): CatalogueProblem[] {
  const problems: CatalogueProblem[] = []
  const seen = { en: new Map<string, string>(), ar: new Map<string, string>() }
  for (const entry of entries) {
    const nameEn = entry.nameEn.trim()
    const nameAr = entry.nameAr.trim()
    if (!nameEn) problems.push({ id: entry.id, problem: 'missing-name-en' })
    if (!nameAr) problems.push({ id: entry.id, problem: 'missing-name-ar' })
    if (!entry.description.trim()) problems.push({ id: entry.id, problem: 'missing-description' })
    if (entry.sampled && !entry.licenseRef?.trim()) {
      problems.push({ id: entry.id, problem: 'sample-without-license' })
    }
    for (const [language, name] of [
      ['en', nameEn],
      ['ar', nameAr],
    ] as const) {
      if (!name) continue
      const key = name.toLowerCase()
      const first = seen[language].get(key)
      if (first) problems.push({ id: entry.id, problem: 'duplicate-name', language, name })
      else seen[language].set(key, entry.id)
    }
  }
  return problems
}

/** Rule 6: generators with no catalogue entry, which the build warns about. */
export function missingCatalogueEntries(
  generatorIds: readonly string[],
  entries: readonly CatalogueEntry[],
): string[] {
  const known = new Set(entries.map((entry) => entry.id))
  return generatorIds.filter((id) => !known.has(id))
}

function normalise(text: string): string {
  return text.trim().toLowerCase()
}

/**
 * Rule 3: search over both names and the description, so an Arabic query finds
 * a sound whose English name differs, and the other way round.
 */
export function searchCatalogue(
  entries: readonly CatalogueEntry[],
  query: string,
): CatalogueEntry[] {
  const needle = normalise(query)
  if (!needle) return [...entries]
  return entries.filter((entry) =>
    [entry.nameEn, entry.nameAr, entry.description].some((field) =>
      normalise(field).includes(needle),
    ),
  )
}

/** Rule 2: the picker groups by family, in the order the families are declared. */
export function groupByFamily(
  entries: readonly CatalogueEntry[],
): Record<CatalogueFamily, CatalogueEntry[]> {
  const groups = Object.fromEntries(
    CATALOGUE_FAMILIES.map((family) => [family, [] as CatalogueEntry[]]),
  ) as Record<CatalogueFamily, CatalogueEntry[]>
  for (const entry of entries) groups[entry.family].push(entry)
  return groups
}
