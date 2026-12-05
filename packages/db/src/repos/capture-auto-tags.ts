/**
 * Learning HUB, auto tag repository (migrations 327 and 328, spec 17 file 25, RLS-003).
 *
 * Storage and application only: which tags a text earns, and what a valid pattern is, are decided
 * by the pure core module `capture/auto-tags`. This file persists patterns (synced, tombstoned
 * deletes), writes the auto tags a capture earns (marked in `auto_tags`), and keeps the tags a
 * person removed in `removed_tags` so a pattern never adds them back to that capture (rule 4).
 * No model service is involved (rule 2). Patterns belong to this user's database (rule 5).
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import {
  autoTagsFor,
  validatePattern,
  withRemovedTag,
  type AutoTagPattern,
  type PatternError,
} from '@learning-hub/core/capture/auto-tags'
import { getDb, type LearningHubDB } from '../client'
import { captureAutoTagPatterns, quickCaptures, type CaptureAutoTagPatternRow } from '../schema'

type Opts = { db?: LearningHubDB; now?: Date }

const toCore = (row: CaptureAutoTagPatternRow): AutoTagPattern => {
  let matches: (string | number)[] = []
  try {
    const parsed: unknown = JSON.parse(row.matchesJson)
    if (Array.isArray(parsed)) {
      matches = parsed.filter(
        (m): m is string | number => typeof m === 'string' || typeof m === 'number',
      )
    }
  } catch {
    // A corrupt row matches nothing rather than breaking every capture.
  }
  return { id: row.patternKey, tag: row.tag, matches, enabled: row.enabled }
}

/** Live patterns in creation order. Tombstones stay out. */
export function listPatterns(opts: Opts = {}): AutoTagPattern[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(captureAutoTagPatterns)
    .where(isNull(captureAutoTagPatterns.deletedAt))
    .orderBy(asc(captureAutoTagPatterns.id))
    .all()
    .map(toCore)
}

export type AddPatternResult =
  { ok: true; pattern: AutoTagPattern } | { ok: false; error: PatternError }

/** Validate and store a pattern. */
export function addPattern(
  input: { tag: string; matches: (string | number)[] },
  opts: Opts = {},
): AddPatternResult {
  const db = opts.db ?? getDb()
  const error = validatePattern(input, listPatterns(opts).length)
  if (error) return { ok: false, error }
  const at = (opts.now ?? new Date()).toISOString()
  const patternKey = `pat_${globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`
  const matches = input.matches
    .map((m) => (typeof m === 'number' ? m : String(m).trim()))
    .filter((m) => m !== '')
  db.insert(captureAutoTagPatterns)
    .values({
      patternKey,
      tag: input.tag.trim(),
      matchesJson: JSON.stringify(matches),
      enabled: true,
      createdAt: at,
      updatedAt: at,
    })
    .run()
  return { ok: true, pattern: { id: patternKey, tag: input.tag.trim(), matches, enabled: true } }
}

/** Pause or resume a pattern. False for an unknown key. */
export function setPatternEnabled(patternKey: string, enabled: boolean, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  return (
    db
      .update(captureAutoTagPatterns)
      .set({ enabled, updatedAt: at })
      .where(
        and(
          eq(captureAutoTagPatterns.patternKey, patternKey),
          isNull(captureAutoTagPatterns.deletedAt),
        ),
      )
      .returning()
      .get() !== undefined
  )
}

/** Delete a pattern as a tombstone so sync carries the deletion. Tags it already added stay. */
export function removePattern(patternKey: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  return (
    db
      .update(captureAutoTagPatterns)
      .set({ deletedAt: at, updatedAt: at })
      .where(
        and(
          eq(captureAutoTagPatterns.patternKey, patternKey),
          isNull(captureAutoTagPatterns.deletedAt),
        ),
      )
      .returning()
      .get() !== undefined
  )
}

/**
 * Add the tags this capture's text earns, marked auto. Returns the tags added. A tag already on
 * the capture, or one the person removed from it, is skipped by the core.
 */
export function applyAutoTags(captureId: number, opts: Opts = {}): string[] {
  const db = opts.db ?? getDb()
  const capture = db.select().from(quickCaptures).where(eq(quickCaptures.id, captureId)).get()
  if (!capture) return []
  const hits = autoTagsFor(listPatterns(opts), {
    text: capture.text,
    existingTags: capture.tags ?? [],
    removedTags: capture.removedTags ?? [],
  })
  if (hits.length === 0) return []
  const added = hits.map((h) => h.tag)
  db.update(quickCaptures)
    .set({
      tags: [...(capture.tags ?? []), ...added],
      autoTags: [...(capture.autoTags ?? []), ...added],
    })
    .where(eq(quickCaptures.id, captureId))
    .run()
  return added
}

/**
 * Remove a tag from one capture. If it was an auto tag it goes into `removed_tags`, so it stays
 * removed for this item (rule 4); a manual tag is simply removed. False for an unknown capture.
 */
export function removeTagFromCapture(captureId: number, tag: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const capture = db.select().from(quickCaptures).where(eq(quickCaptures.id, captureId)).get()
  if (!capture) return false
  const fold = (t: string) => t.toLocaleLowerCase()
  // Use the stored spelling of the auto tag, so the removal matches what a pattern would add.
  const stored = (capture.autoTags ?? []).find((t) => fold(t) === fold(tag))
  const wasAuto = stored !== undefined
  db.update(quickCaptures)
    .set({
      tags: (capture.tags ?? []).filter((t) => fold(t) !== fold(tag)),
      autoTags: (capture.autoTags ?? []).filter((t) => fold(t) !== fold(tag)),
      removedTags: wasAuto
        ? withRemovedTag(capture.removedTags ?? [], stored ?? tag)
        : (capture.removedTags ?? null),
    })
    .where(eq(quickCaptures.id, captureId))
    .run()
  return true
}
