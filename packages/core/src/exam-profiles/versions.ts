/**
 * Profile versioning (spec 24/01 ARE-001 rule 5, ARE-006). Pure.
 *
 * Every save writes a snapshot of the config into `exam_profile_versions`, and
 * an attempt stores the version it was sat under. Archiving therefore keeps
 * history readable, and editing a profile never changes what an old attempt
 * says it was scored by.
 */
import type { ExamProfileConfig } from './types'

/** JSON with object keys sorted, so the same config always produces the same text. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(',')}}`
}

/**
 * Stable 32-bit FNV-1a hash of the canonical config, as 8 hex characters. Used
 * to tell "the user re-saved the same paper" from "the paper changed", without
 * comparing whole documents in the database.
 */
export function configHash(config: ExamProfileConfig): string {
  const text = canonicalJson(config)
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

/** True when two configs are the same paper, ignoring key order. */
export function configsEqual(a: ExamProfileConfig, b: ExamProfileConfig): boolean {
  return canonicalJson(a) === canonicalJson(b)
}

/** One stored version of a profile. */
export interface ProfileSnapshot {
  profileId: number
  version: number
  configJson: string
  hash: string
  createdAt: string
}

/** The snapshot row to write for `config` at `version`. */
export function snapshotFor(
  profileId: number,
  version: number,
  config: ExamProfileConfig,
  createdAt: string,
): ProfileSnapshot {
  return {
    profileId,
    version,
    configJson: canonicalJson(config),
    hash: configHash(config),
    createdAt,
  }
}
