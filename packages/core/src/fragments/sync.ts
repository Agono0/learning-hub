/**
 * FRG-006 and FRG-008 rule 6: fragments sync between devices and export as a
 * file, and a delete beats an edit.
 *
 * The rule that decides most of this file is the tombstone: a fragment deleted
 * on one device must not come back because another device still had it and
 * edited it. A tombstone therefore wins over any edit, whatever the timestamps
 * say, and it keeps the earliest delete time so two devices that both deleted
 * agree on when.
 */
import { normalizeArabic } from '../i18n/arabic-text'
import { isDeleted, liveFragments, type Fragment, type FragmentResult } from './types'

export const FRAGMENT_BUNDLE_FORMAT = 1

export interface FragmentBundle {
  format: number
  exportedAt: string
  fragments: Fragment[]
}

/**
 * The stable natural key a fragment syncs under, in the shape
 * `computeRecordNaturalKey` in `packages/db/src/sync.ts` uses for other tables.
 */
export function fragmentRecordKey(fragment: Fragment): string {
  const title = normalizeArabic(fragment.title.trim())
  return `fragment:${fragment.kind}:${title}`
}

export function exportFragments(fragments: Fragment[], now: Date): string {
  const bundle: FragmentBundle = {
    format: FRAGMENT_BUNDLE_FORMAT,
    exportedAt: now.toISOString(),
    fragments: fragments.map((f) => ({ ...f })),
  }
  return JSON.stringify(bundle, null, 2)
}

function isFragment(value: unknown): value is Fragment {
  if (typeof value !== 'object' || value === null) return false
  const f = value as Partial<Fragment>
  return (
    typeof f.id === 'string' &&
    (f.kind === 'text' || f.kind === 'image' || f.kind === 'ink') &&
    typeof f.text === 'string' &&
    typeof f.title === 'string' &&
    Array.isArray(f.tags) &&
    typeof f.createdAt === 'string' &&
    typeof f.updatedAt === 'string'
  )
}

/** FRG-006 rule 3: a bundle written by this module reads back the same. */
export function importFragments(
  json: string,
): FragmentResult<{ fragments: Fragment[]; skipped: number }> {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    return { ok: false, code: 'unknown_format' }
  }
  if (typeof parsed !== 'object' || parsed === null) return { ok: false, code: 'unknown_format' }
  const bundle = parsed as Partial<FragmentBundle>
  if (bundle.format !== FRAGMENT_BUNDLE_FORMAT || !Array.isArray(bundle.fragments)) {
    return { ok: false, code: 'unknown_format' }
  }
  const fragments: Fragment[] = []
  let skipped = 0
  for (const value of bundle.fragments) {
    if (isFragment(value)) fragments.push({ ...value, tags: [...value.tags] })
    else skipped += 1
  }
  return { ok: true, fragments, skipped }
}

export interface MergeResult {
  fragments: Fragment[]
  /** Fragments that are tombstones after the merge. */
  deleted: number
  /** Ids where both sides held different edits and the later one won. */
  conflicts: string[]
}

function later(a: Fragment, b: Fragment): Fragment {
  if (a.updatedAt === b.updatedAt) return a
  return a.updatedAt > b.updatedAt ? a : b
}

/** Rule 6: the delete wins as a tombstone, and the earliest delete time is kept. */
function mergeOne(local: Fragment, remote: Fragment): { fragment: Fragment; conflict: boolean } {
  if (isDeleted(local) || isDeleted(remote)) {
    const times = [local.deletedAt, remote.deletedAt].filter(
      (t): t is string => typeof t === 'string' && t.length > 0,
    )
    const deletedAt = times.sort()[0] ?? local.updatedAt
    const base = later(local, remote)
    return { fragment: { ...base, deletedAt, updatedAt: deletedAt }, conflict: false }
  }
  if (local.updatedAt !== remote.updatedAt) {
    return { fragment: later(local, remote), conflict: true }
  }
  return { fragment: local, conflict: false }
}

export function mergeFragments(local: Fragment[], remote: Fragment[]): MergeResult {
  const byId = new Map<string, Fragment>()
  for (const fragment of local) byId.set(fragment.id, fragment)
  const conflicts: string[] = []
  for (const fragment of remote) {
    const mine = byId.get(fragment.id)
    if (!mine) {
      byId.set(fragment.id, { ...fragment })
      continue
    }
    const merged = mergeOne(mine, fragment)
    byId.set(fragment.id, merged.fragment)
    if (merged.conflict) conflicts.push(fragment.id)
  }
  const fragments = [...byId.values()]
  return { fragments, deleted: fragments.filter(isDeleted).length, conflicts }
}

/** The library shows live fragments only; a tombstone stays for sync, not for the reader. */
export function visibleFragments(fragments: Fragment[]): Fragment[] {
  return liveFragments(fragments)
}
