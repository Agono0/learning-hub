/**
 * A legal hold names a workspace or the install (#6371).
 *
 * The row was keyed on `workspace_id`, so the only hold it could carry was one on a workspace and a
 * hold on the install had nowhere to go: a primary key cannot be null. These tests are about the
 * shape that replaced it - a surrogate `id`, a nullable `workspace_id` where NULL means the install,
 * one row per workspace and at most one install row - and about the reads that have to ask both
 * halves, because a hold on the install covers every workspace.
 *
 * They write rows directly. Nothing in production writes this table yet (`LEGAL_HOLD_HAS_WRITER`),
 * which is the state this change prepares for rather than a fix of.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  createWorkspace,
  initDb,
  setDb,
  workspaceRulesRepo,
  type LearningHubDB,
} from '../src/index'
import { workspaceLegalHolds } from '../src/schema'

let db: LearningHubDB

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'legal-hold-')), 'db.sqlite') })
  setDb(db)
})

const NOW = new Date('2026-12-07T09:00:00.000Z')
const LATER = new Date(NOW.getTime() + 31 * 86_400_000)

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

/** An open-ended hold, on a workspace or on the install when `workspaceId` is null. */
function hold(id: string, workspaceId: string | null, authorityRef = `case-${id}`): void {
  db.insert(workspaceLegalHolds)
    .values({
      id,
      workspaceId,
      authorityRef,
      endsAtMs: null,
      openEnded: true,
      sinceMs: NOW.getTime(),
      setBy: 'operator',
    })
    .run()
}

describe('a hold on the install', () => {
  it('is the row read when the install itself is asked about', () => {
    hold('h-install', null)
    expect(workspaceRulesRepo.readLegalHold(null, { db })).toEqual({
      authorityRef: 'case-h-install',
      endsAtMs: null,
      openEnded: true,
      sinceMs: NOW.getTime(),
    })
  })

  it('covers a workspace that has no hold of its own', () => {
    const ws = workspace('covered')
    hold('h-install', null)
    expect(workspaceRulesRepo.readLegalHold(ws, { db })?.authorityRef).toBe('case-h-install')
  })

  it('gives way to the row that names the workspace', () => {
    const ws = workspace('own')
    hold('h-install', null, 'case-install')
    hold('h-own', ws, 'case-own')
    expect(workspaceRulesRepo.readLegalHold(ws, { db })?.authorityRef).toBe('case-own')
  })

  it('pauses retention for the whole install, before and after a workspace window', () => {
    hold('h-install', null)
    expect(workspaceRulesRepo.installRetentionPaused(NOW.getTime(), { db })).toBe(true)
    expect(workspaceRulesRepo.installRetentionPaused(LATER.getTime(), { db })).toBe(true)
    expect(workspaceRulesRepo.workspacesWithRetentionPaused(NOW.getTime(), { db })).toEqual(
      new Set<string>(),
    )
  })
})

describe('the two uniqueness facts', () => {
  it('refuses a second install row', () => {
    hold('h-install-1', null)
    expect(() => hold('h-install-2', null)).toThrow()
  })

  it('refuses a second row for the same workspace', () => {
    const ws = workspace('twice')
    hold('h-1', ws)
    expect(() => hold('h-2', ws)).toThrow()
  })

  it('allows one row per workspace across workspaces', () => {
    hold('h-a', workspace('a'))
    hold('h-b', workspace('b'))
    expect(db.select().from(workspaceLegalHolds).all()).toHaveLength(2)
  })
})
