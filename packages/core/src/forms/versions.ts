/**
 * Form version history helpers (FFM-008, spec 14.2).
 *
 * Pure functions: the repo stores versions, this module decides what a
 * restore means and what changed between two versions.
 */
import { fieldHealth, type FormField } from './fields'

/** A stored version definition: the field set and the form settings. */
export interface VersionDefinition {
  fields: FormField[]
  settings?: { properties?: { id: string; type: string; deletedAt: number | null }[] }
}

export interface RestorePlan {
  /** The fields to write back, with their ORIGINAL ids so old responses
   * (whose values are keyed by field id) still read correctly. */
  fields: FormField[]
  /** Fields whose property is gone or has an incompatible type now (rule
   * 10): they are restored as part of the history but flagged, never made
   * to look healthy. */
  brokenFieldIds: string[]
}

/**
 * Plan a restore (rule 4 and rule 10). `currentProperties` is the database's
 * property list NOW, not the list at the time of the version.
 */
export function planRestore(
  definition: VersionDefinition,
  currentProperties: { id: string; type: string; deletedAt: number | null }[],
): RestorePlan {
  const brokenFieldIds = definition.fields
    .filter((f) => fieldHealth(f, currentProperties) !== 'ok')
    .map((f) => f.id)
  return { fields: definition.fields, brokenFieldIds }
}

export interface VersionDiff {
  added: string[]
  removed: string[]
  /** Field ids whose label, required flag or rules differ. */
  changed: { id: string; before: string; after: string }[]
}

/** Field-level diff between an older and a newer definition (FFM-008 UI). */
export function diffVersions(before: VersionDefinition, after: VersionDefinition): VersionDiff {
  const a = new Map(before.fields.map((f) => [f.id, f]))
  const b = new Map(after.fields.map((f) => [f.id, f]))
  const changed: VersionDiff['changed'] = []
  for (const [id, f] of b) {
    const old = a.get(id)
    if (!old) continue
    const sig = (x: FormField) => JSON.stringify([x.label, x.required, x.rules, x.help])
    if (sig(old) !== sig(f)) changed.push({ id, before: old.label, after: f.label })
  }
  return {
    added: [...b.keys()].filter((id) => !a.has(id)),
    removed: [...a.keys()].filter((id) => !b.has(id)),
    changed,
  }
}
