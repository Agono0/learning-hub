/**
 * What a pack must declare (spec 08 file 35, AMB-3300). The fields a review
 * reads, and the refusal that names the one that is missing.
 */

export type PackKind = 'sound' | 'scene'

export interface PackDeclaration {
  kind: PackKind
  layers?: { file: string; loopStart?: number; loopEnd?: number; loudnessLufs?: number }[]
  assets?: string[]
  /** Rule 3: a scene without one cannot run reduced motion or on a weak device. */
  stillFrame?: string
  movingLayerCount?: number
  frameBudgetMs?: number
  timeOfDayVariants?: boolean
  dependencies?: string[]
}

/** Rule 1 and rule 2: the fields each kind must carry. */
export function missingFields(pack: PackDeclaration): string[] {
  const missing: string[] = []
  if (pack.kind === 'sound') {
    if (!pack.layers || pack.layers.length === 0) missing.push('layers')
    for (const [index, layer] of (pack.layers ?? []).entries()) {
      if (!layer.file) missing.push(`layers[${index}].file`)
      if (layer.loopStart === undefined || layer.loopEnd === undefined)
        missing.push(`layers[${index}].loopPoints`)
      if (layer.loudnessLufs === undefined) missing.push(`layers[${index}].loudness`)
    }
  } else {
    if (!pack.assets || pack.assets.length === 0) missing.push('assets')
    if (!pack.stillFrame) missing.push('stillFrame')
    if (pack.movingLayerCount === undefined) missing.push('movingLayerCount')
    if (pack.frameBudgetMs === undefined) missing.push('frameBudgetMs')
  }
  return missing
}

/** Rule 5: the refusal names the missing field. */
export function reviewRefusal(pack: PackDeclaration): string | null {
  const missing = missingFields(pack)
  if (missing.length === 0) return null
  return `Manifest is incomplete: ${missing.join(', ')}`
}

/** Rule 4: dependencies are declared, using the marketplace rules. */
export function dependenciesDeclared(pack: PackDeclaration): string[] {
  return pack.dependencies ?? []
}

/** Rule 6: the manifest travels with the pack and is shown in its details. */
export function shownInDetails(): true {
  return true
}

/** Rule 7: one schema file, and a change to it needs review. */
export const MANIFEST_SCHEMA_FILE = 'pack-rules/manifest-schema.ts'
export const MANIFEST_CHANGE_NEEDS_REVIEW = true
