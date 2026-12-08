/**
 * Learning HUB — Site block list repository (lane A6, spec 37).
 *
 * Storage for the list a person maintains by hand: which sites they do not
 * want to open. The matching rules are pure and live in core
 * (`@learning-hub/core/focus-lock`); this file only stores, validates on the
 * way in, and counts.
 *
 * Three tables, three jobs:
 * - `focus_blocklist` is the list itself.
 * - `focus_blocklist_hits` is the aggregate the editor sorts by.
 * - `focus_navigation_decisions` is the append-only record of every decision a
 *   surface outside the extension worker made, so a block can be explained
 *   afterwards.
 */
import { and, desc, eq, isNull, sql } from 'drizzle-orm'
import { parseBlockEntry, type BlockEntry } from '@learning-hub/core/focus-lock'
import {
  focusBlocklist,
  focusBlocklistHits,
  focusNavigationDecisions,
  type FocusBlocklistHitRow,
  type FocusBlocklistRow,
  type FocusNavigationDecisionRow,
} from '../schema'
import { getDb, type LearningHubDB } from '../client'
import { withTransaction } from '../transaction'

// The row types live in schema.ts; re-exporting them here made `export * from
// './repos'` and `export * from './schema'` ambiguous (TS2308), so they are
// imported and re-used rather than redeclared.

export interface BlockEntryInput {
  pattern: string
  scope?: 'host' | 'suffix'
  note?: string
}

/** The stored list, most recently added first. */
/**
 * Who a blocklist entry belongs to (#2421). `null` is the install's own list, which is what every
 * row written before this scope existed is, and it matches null rather than matching nothing.
 */
export interface BlocklistScope {
  actorId: string | null
  db?: LearningHubDB
}

const blockScope = (actorId: string | null) =>
  actorId === null ? isNull(focusBlocklist.actorId) : eq(focusBlocklist.actorId, actorId)

export function listBlockEntries(scope: BlocklistScope): FocusBlocklistRow[] {
  const conn = scope.db ?? getDb()
  return conn
    .select()
    .from(focusBlocklist)
    .where(blockScope(scope.actorId))
    .orderBy(desc(focusBlocklist.createdAt))
    .all()
}

/** The stored list as core `BlockEntry` values, for `decideNavigation`. */
export function listBlockRules(scope: BlocklistScope): BlockEntry[] {
  return listBlockEntries(scope).map((row) => ({
    id: row.id,
    pattern: row.pattern,
    scope: row.scope,
    note: row.note ?? undefined,
    createdAt: row.createdAt,
  }))
}

/**
 * Adds one entry. The pattern is parsed first, so what lands in the table is
 * already normalized; a duplicate (same pattern and scope) returns null
 * instead of throwing, which is what the editor wants when a site is already
 * on the list.
 */
export function addBlockEntry(
  input: BlockEntryInput,
  owner: BlocklistScope,
): { ok: true; entry: FocusBlocklistRow } | { ok: false; error: string } {
  const parsed = parseBlockEntry(input.pattern, input.note)
  if (!parsed.ok) return { ok: false, error: parsed.error ?? 'invalid' }
  const entryScope = input.scope ?? parsed.scope
  const conn = owner.db ?? getDb()
  const nowIso = new Date().toISOString()
  const inserted = conn
    .insert(focusBlocklist)
    .values({
      actorId: owner.actorId,
      pattern: parsed.pattern,
      scope: entryScope,
      note: parsed.note ?? null,
      createdAt: nowIso,
      updatedAt: nowIso,
    })
    .onConflictDoNothing()
    .returning()
    .all()
  const entry = inserted[0]
  if (!entry) return { ok: false, error: 'duplicate' }
  return { ok: true, entry }
}

/** Changes an entry's note, scope or pattern. Returns null when the row is gone. */
export function updateBlockEntry(
  id: number,
  input: Partial<BlockEntryInput>,
  owner: BlocklistScope,
): { ok: true; entry: FocusBlocklistRow } | { ok: false; error: string } {
  const conn = owner.db ?? getDb()
  const existing = conn
    .select()
    .from(focusBlocklist)
    .where(and(eq(focusBlocklist.id, id), blockScope(owner.actorId)))
    .get()
  if (!existing) return { ok: false, error: 'missing' }
  const patch: Partial<FocusBlocklistRow> = { updatedAt: new Date().toISOString() }
  if (input.pattern !== undefined) {
    const parsed = parseBlockEntry(input.pattern, input.note ?? existing.note ?? undefined)
    if (!parsed.ok) return { ok: false, error: parsed.error ?? 'invalid' }
    patch.pattern = parsed.pattern
    if (input.note === undefined && parsed.note !== undefined) patch.note = parsed.note
  }
  if (input.scope !== undefined) patch.scope = input.scope
  if (input.note !== undefined) {
    const note = input.note.trim()
    if (note.length > 120) return { ok: false, error: 'too-long' }
    patch.note = note || null
  }
  const updated = conn
    .update(focusBlocklist)
    .set(patch)
    .where(eq(focusBlocklist.id, id))
    .returning()
    .all()
  const entry = updated[0]
  if (!entry) return { ok: false, error: 'missing' }
  return { ok: true, entry }
}

/** Removes one entry. False when it was already gone. */
export function deleteBlockEntry(id: number, owner: BlocklistScope): boolean {
  const conn = owner.db ?? getDb()
  const res = conn
    .delete(focusBlocklist)
    .where(and(eq(focusBlocklist.id, id), blockScope(owner.actorId)))
    .run()
  return (res?.changes ?? 0) > 0
}

/**
 * Replaces the whole list in one transaction. The editor saves the textarea in
 * one go, and a half-written list is worse than no save at all: either every
 * line lands or none does.
 */
export function replaceBlockEntries(
  entries: BlockEntryInput[],
  owner: BlocklistScope,
): { ok: true; entries: FocusBlocklistRow[] } | { ok: false; errors: string[] } {
  const conn = owner.db ?? getDb()
  const parsed: { pattern: string; scope: 'host' | 'suffix'; note: string | null }[] = []
  const errors: string[] = []
  const seen = new Set<string>()
  for (const item of entries) {
    const result = parseBlockEntry(item.pattern, item.note)
    if (!result.ok) {
      errors.push(`${item.pattern}: ${result.error ?? 'invalid'}`)
      continue
    }
    const scope = item.scope ?? result.scope
    const key = `${scope}:${result.pattern}`
    if (seen.has(key)) continue
    seen.add(key)
    parsed.push({ pattern: result.pattern, scope, note: result.note ?? null })
  }
  if (errors.length > 0) return { ok: false, errors }
  const nowIso = new Date().toISOString()
  withTransaction((tx) => {
    // Replacing is the caller's list only: another person's entries are not this save's to delete.
    tx.delete(focusBlocklist).where(blockScope(owner.actorId)).run()
    for (const entry of parsed) {
      tx.insert(focusBlocklist)
        .values({ ...entry, actorId: owner.actorId, createdAt: nowIso, updatedAt: nowIso })
        .run()
    }
  }, conn)
  return { ok: true, entries: listBlockEntries(owner) }
}

/**
 * Counts one attempt on a blocked host. The row is an aggregate: `hits` goes
 * up by one and `last_hit_at` moves, so the editor can rank by cost without
 * reading an event log.
 */
export function recordBlockHit(
  input: { host: string; pattern?: string | null; at?: string },
  database?: LearningHubDB,
): FocusBlocklistHitRow {
  const conn = database ?? getDb()
  const nowIso = input.at ?? new Date().toISOString()
  const rows = conn
    .insert(focusBlocklistHits)
    .values({
      host: input.host,
      pattern: input.pattern ?? null,
      hits: 1,
      firstHitAt: nowIso,
      lastHitAt: nowIso,
    })
    .onConflictDoUpdate({
      target: focusBlocklistHits.host,
      set: {
        hits: sql`${focusBlocklistHits.hits} + 1`,
        lastHitAt: nowIso,
        pattern: input.pattern ?? null,
      },
    })
    .returning()
    .all()
  return rows[0]!
}

/** Blocked hosts ordered by how often they were attempted. */
export function listBlockHits(limit = 20, database?: LearningHubDB): FocusBlocklistHitRow[] {
  const conn = database ?? getDb()
  return conn
    .select()
    .from(focusBlocklistHits)
    .orderBy(desc(focusBlocklistHits.hits), desc(focusBlocklistHits.lastHitAt))
    .limit(limit)
    .all()
}

/**
 * Appends one navigation decision. Append-only by contract: there is no update
 * or delete function in this module, and nothing else writes the table.
 */
export function recordNavigationDecision(
  input: {
    host: string
    outcome: 'allow' | 'block'
    reason: string
    pattern?: string | null
    source?: 'web' | 'extension' | 'native'
    at?: string
  },
  database?: LearningHubDB,
): FocusNavigationDecisionRow {
  const conn = database ?? getDb()
  const rows = conn
    .insert(focusNavigationDecisions)
    .values({
      host: input.host,
      outcome: input.outcome,
      reason: input.reason,
      pattern: input.pattern ?? null,
      source: input.source ?? 'web',
      decidedAt: input.at ?? new Date().toISOString(),
    })
    .returning()
    .all()
  return rows[0]!
}

/** Recent decisions, newest first, optionally only the blocked ones. */
export function listNavigationDecisions(
  options: { limit?: number; outcome?: 'allow' | 'block' } = {},
  database?: LearningHubDB,
): FocusNavigationDecisionRow[] {
  const conn = database ?? getDb()
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 500)
  if (options.outcome) {
    return conn
      .select()
      .from(focusNavigationDecisions)
      .where(eq(focusNavigationDecisions.outcome, options.outcome))
      .orderBy(desc(focusNavigationDecisions.decidedAt))
      .limit(limit)
      .all()
  }
  return conn
    .select()
    .from(focusNavigationDecisions)
    .orderBy(desc(focusNavigationDecisions.decidedAt))
    .limit(limit)
    .all()
}
