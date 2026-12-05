/**
 * Cleanup of stale annotations (spec 18/22 ARV-007).
 *
 * Three kinds of mess are found and each is shown with its count before anything runs: duplicates (same kind, same
 * range, same text, compared after the shared Arabic fold), empty notes (no text and no tags) and marks that could
 * not be anchored after the document changed. Nothing is deleted without a confirmation, deletions are recoverable
 * for thirty days, and a highlight that feeds review prompts is never in the delete list, however duplicate it
 * looks: a cleanup that quietly removes someone's revision material is worse than the mess.
 */

import { normalizeArabic } from '../i18n/arabic-text'

export const RECOVERY_DAYS = 30

export type AnnotationKind = 'highlight' | 'note' | 'ink' | 'bookmark'

export interface CleanupAnnotation {
  id: string
  kind: AnnotationKind
  text: string
  note: string | null
  tags: string[]
  range: { start: number; end: number }
  anchorOk: boolean
  /** True when a review prompt was made from this highlight. */
  feedsPrompts: boolean
}

export type CleanupGroup = 'duplicate' | 'empty' | 'unanchored'

export interface PlanGroup {
  kind: CleanupGroup
  /** Rows a fix would remove. */
  ids: string[]
  count: number
  labelKey: string
}

function folded(value: string): string {
  return normalizeArabic(value.replace(/\s+/g, ' ').trim(), { lowercase: true })
}

/** Duplicates keep the first row of each set and list the rest. */
export function duplicateSets(
  rows: readonly CleanupAnnotation[],
): { keep: string; remove: string[] }[] {
  const byKey = new Map<string, CleanupAnnotation[]>()
  for (const row of rows) {
    // Tags are part of the key: two rows differing in tags are not duplicates, since removing one drops a tag.
    const key = `${row.kind}|${row.range.start}|${row.range.end}|${folded(row.text)}|${[...row.tags].sort().join(',')}`
    const list = byKey.get(key)
    if (list === undefined) byKey.set(key, [row])
    else list.push(row)
  }
  const sets: { keep: string; remove: string[] }[] = []
  for (const list of byKey.values()) {
    const [first, ...rest] = list
    if (first === undefined || rest.length === 0) continue
    sets.push({ keep: first.id, remove: rest.map((r) => r.id) })
  }
  return sets
}

export function emptyRows(rows: readonly CleanupAnnotation[]): string[] {
  return rows
    .filter((r) => r.kind === 'note' && r.text.trim() === '' && r.tags.length === 0)
    .map((r) => r.id)
}

export function unanchoredRows(rows: readonly CleanupAnnotation[]): string[] {
  return rows.filter((r) => !r.anchorOk).map((r) => r.id)
}

/** The plan: what each fix would remove, with counts, and never a prompt-feeding row. */
export function cleanupPlan(rows: readonly CleanupAnnotation[]): PlanGroup[] {
  const byId = new Map(rows.map((r) => [r.id, r]))
  const protectedIds = new Set(rows.filter((r) => r.feedsPrompts).map((r) => r.id))
  const duplicates = duplicateSets(rows)
    .flatMap((set) => set.remove)
    .filter((id) => !protectedIds.has(id))
  const empties = emptyRows(rows).filter((id) => !protectedIds.has(id))
  const unanchored = unanchoredRows(rows).filter((id) => {
    if (protectedIds.has(id)) return false
    const row = byId.get(id)
    return row !== undefined
  })
  return [
    {
      kind: 'duplicate',
      ids: duplicates,
      count: duplicates.length,
      labelKey: 'l6.cleanup.duplicate',
    },
    { kind: 'empty', ids: empties, count: empties.length, labelKey: 'l6.cleanup.empty' },
    {
      kind: 'unanchored',
      ids: unanchored,
      count: unanchored.length,
      labelKey: 'l6.cleanup.unanchored',
    },
  ]
}

export function isClean(plan: readonly PlanGroup[]): boolean {
  return plan.every((group) => group.count === 0)
}

export type RunResult = { ok: true; deleted: string[] } | { ok: false; reason: 'unconfirmed' }

/** Nothing is deleted without the confirmation that showed the counts. */
export function runCleanup(plan: readonly PlanGroup[], opts: { confirmed: boolean }): RunResult {
  if (!opts.confirmed) return { ok: false, reason: 'unconfirmed' }
  return { ok: true, deleted: plan.flatMap((group) => group.ids) }
}

/** The day a deletion stops being recoverable. */
export function recoverableUntil(deletedAt: string): string {
  const at = new Date(deletedAt)
  if (Number.isNaN(at.getTime())) return deletedAt
  return new Date(at.getTime() + RECOVERY_DAYS * 86_400_000).toISOString()
}
