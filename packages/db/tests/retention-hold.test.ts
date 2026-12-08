/**
 * Retention and a legal hold (SUS-002 rule 2).
 *
 * A hold freezes deletion and retention and nothing else. The retention sweep is where that rule has
 * to be visible: a source whose 30 day window has run out is purged on the clock, and a workspace
 * under a hold keeps it until the hold is lifted. Nothing is deleted retroactively at the lift - the
 * row expires from the lift forward - so the sweep is the only place the difference shows.
 *
 * These tests write the hold row directly. Nothing in production can place one yet, and that is the
 * point: the rule is enforced before there is a surface that can enter the state.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  createSource,
  createWorkspace,
  deleteSource,
  initDb,
  purgeSourceTrash,
  setDb,
  workspaceRulesRepo,
  type LearningHubDB,
} from '../src/index'
import { sources, workspaceLegalHolds } from '../src/schema'

let db: LearningHubDB

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'rh-')), 'db.sqlite') })
  setDb(db)
})

const NOW = new Date('2026-12-07T09:00:00.000Z')
/** One day past the 30 day window `deleteSource` sets, so every trashed row below is due. */
const AFTER_WINDOW = new Date(NOW.getTime() + 31 * 86_400_000)

function workspace(name: string): string {
  const created = createWorkspace(
    {
      name,
      slug: `${name}-${Math.random().toString(36).slice(2, 8)}`,
      creatorId: `u-${Math.random().toString(36).slice(2, 8)}`,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    },
    { db, now: NOW.toISOString() },
  ) as { workspaceId: string }
  return created.workspaceId
}

/** A source in `workspaceId`, trashed at NOW, so its window runs out at NOW plus 30 days. */
function trashedSource(workspaceId: string): number {
  const source = createSource({ kind: 'article', title: 'Expires', content: 'body' }, { db })!
  db.update(sources).set({ workspaceId }).where(eq(sources.id, source.id)).run()
  expect(deleteSource(source.id, { workspaceId, now: NOW, db })).toBe(true)
  return source.id
}

function hold(workspaceId: string, over: { endsAtMs?: number | null; openEnded?: boolean } = {}) {
  db.insert(workspaceLegalHolds)
    .values({
      id: 'hold-retention',
      workspaceId,
      authorityRef: 'case-2026-11',
      endsAtMs: over.endsAtMs ?? null,
      openEnded: over.openEnded ?? true,
      sinceMs: NOW.getTime(),
      setBy: 'operator',
    })
    .run()
}

function trashRows(): number {
  const row = db.$client.prepare('SELECT COUNT(*) AS n FROM "source_trash"').get() as { n: number }
  return row.n
}

describe('the retention sweep and a legal hold', () => {
  it('purges an expired row when no hold is recorded', () => {
    const ws = workspace('retention-plain')
    trashedSource(ws)
    expect(trashRows()).toBe(1)
    expect(purgeSourceTrash({ now: AFTER_WINDOW, db })).toBe(1)
    expect(trashRows()).toBe(0)
  })

  it('keeps the row while a hold is in force, and the sweep says it purged nothing', () => {
    const ws = workspace('retention-held')
    trashedSource(ws)
    hold(ws, { openEnded: true })
    expect(purgeSourceTrash({ now: AFTER_WINDOW, db })).toBe(0)
    expect(trashRows()).toBe(1)
  })

  it('resumes once the hold end date has passed', () => {
    const ws = workspace('retention-ended')
    trashedSource(ws)
    hold(ws, { endsAtMs: NOW.getTime() - 1000, openEnded: false })
    expect(purgeSourceTrash({ now: AFTER_WINDOW, db })).toBe(1)
    expect(trashRows()).toBe(0)
  })

  it('does not pause a workspace the hold does not name', () => {
    const held = workspace('retention-held-a')
    const other = workspace('retention-other-b')
    trashedSource(held)
    trashedSource(other)
    hold(held, { openEnded: true })
    expect(purgeSourceTrash({ now: AFTER_WINDOW, db })).toBe(1)
    expect(trashRows()).toBe(1)
    const left = db.$client.prepare('SELECT "workspace_id" AS ws FROM "source_trash"').get() as {
      ws: string
    }
    expect(left.ws).toBe(held)
  })

  it('names the held workspace, and stops naming it once an end date has passed', () => {
    const held = workspace('retention-names')
    const ended = workspace('retention-names-ended')
    hold(held, { openEnded: true })
    hold(ended, { endsAtMs: NOW.getTime() - 1000, openEnded: false })
    expect(workspaceRulesRepo.workspacesWithRetentionPaused(NOW.getTime(), { db })).toEqual(
      new Set([held]),
    )
    expect(
      workspaceRulesRepo.workspacesWithRetentionPaused(AFTER_WINDOW.getTime(), { db }),
    ).toEqual(new Set([held]))
  })
})
