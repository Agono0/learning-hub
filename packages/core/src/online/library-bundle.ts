/**
 * Moving a workspace library between workspaces (MKT-505).
 *
 * AS BUILT: single item import and its failure classes stay in design-systems/import-errors.ts and
 * design-systems/share.ts, licence rules in online/license.ts, and the workspace library list in
 * online/library-governance.ts. This module adds the bundle: its manifest, the per item result, the
 * credit fields, and the rule that an import activates nothing.
 */

import type { License } from './license'

/** Rule 7: the bundle is capped at 500 items and 50 MB. */
export const BUNDLE_MAX_ITEMS = 500
export const BUNDLE_MAX_BYTES = 50 * 1024 * 1024

export interface BundleEntry {
  originId: string
  originWorkspace: string
  name: string
  version: number
  license: License
  authorHandle: string
  bytes: number
}

export interface BundleManifest {
  version: 1
  entries: BundleEntry[]
  totalBytes: number
}

export type BundleProblem = 'too_many_items' | 'too_large' | 'bad_manifest'

export function validateBundle(manifest: BundleManifest): BundleProblem[] {
  const problems: BundleProblem[] = []
  if (!Array.isArray(manifest.entries)) return ['bad_manifest']
  if (manifest.entries.length > BUNDLE_MAX_ITEMS) problems.push('too_many_items')
  const total = manifest.totalBytes ?? manifest.entries.reduce((sum, entry) => sum + entry.bytes, 0)
  if (total > BUNDLE_MAX_BYTES) problems.push('too_large')
  return problems
}

export interface ImportedItem {
  /** Rule 3: a new local id, with the origin kept for credit. */
  localId: string
  originId: string
  originWorkspace: string
  license: License
  /** Rule 5: the handle stays text credit; no account is created. */
  creditHandle: string
  version: number
}

export type ItemResult =
  | { ok: true; item: ImportedItem }
  | { ok: false; originId: string; reason: 'license_blocks_reuse' | 'invalid' }

/** Rule 4: a licence that forbids reuse blocks that item and reports it. */
export function importItem(entry: BundleEntry, localId: string, valid: boolean): ItemResult {
  if (!valid) return { ok: false, originId: entry.originId, reason: 'invalid' }
  if (entry.license === 'ARR') {
    return { ok: false, originId: entry.originId, reason: 'license_blocks_reuse' }
  }
  return {
    ok: true,
    item: {
      localId,
      originId: entry.originId,
      originWorkspace: entry.originWorkspace,
      license: entry.license,
      creditHandle: entry.authorHandle,
      version: entry.version,
    },
  }
}

export interface ImportOutcome {
  results: ItemResult[]
  /** Rule 2: one failing item never stops the others. */
  imported: number
  failed: number
  /** Rule 6: an import activates nothing and leaves the workspace default alone. */
  activated: false
  changedDefault: false
}

export function importBundle(
  entries: readonly BundleEntry[],
  idFor: (entry: BundleEntry, index: number) => string,
  valid: (entry: BundleEntry) => boolean,
): ImportOutcome {
  const results = entries.map((entry, index) =>
    importItem(entry, idFor(entry, index), valid(entry)),
  )
  const imported = results.filter((result) => result.ok).length
  return {
    results,
    imported,
    failed: results.length - imported,
    activated: false,
    changedDefault: false,
  }
}
