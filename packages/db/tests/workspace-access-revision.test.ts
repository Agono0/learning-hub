/**
 * The workspace access revision (spec 11 PRM-102 rule 2): one counter per workspace, bumped in the
 * database so two writers cannot both believe they produced the same number.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  bumpWorkspaceAccessRevision,
  initDb,
  readWorkspaceAccessRevision,
  setDb,
  workspaces,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-access-rev-')), 'db.sqlite') })
  setDb(db)
})

function seedWorkspace(): string {
  const id = `ws-${Math.random().toString(36).slice(2, 8)}`
  db.insert(workspaces)
    .values({
      id,
      name: 'Studio',
      slug: id,
      createdBy: 'actor-1',
      createdWith: {},
      createdAt: '2026-01-01T00:00:00.000Z',
    })
    .run()
  return id
}

describe('workspace access revision', () => {
  it('starts at zero, so a workspace that never bumped has invalidated nothing', () => {
    const id = seedWorkspace()
    expect(readWorkspaceAccessRevision(id, { db })).toBe(0)
  })

  it('bumps by one and answers the value the write produced', () => {
    const id = seedWorkspace()
    expect(bumpWorkspaceAccessRevision(id, { db })).toBe(1)
    expect(bumpWorkspaceAccessRevision(id, { db })).toBe(2)
    expect(readWorkspaceAccessRevision(id, { db })).toBe(2)
  })

  it('answers null for a workspace that does not exist', () => {
    expect(readWorkspaceAccessRevision('nope', { db })).toBeNull()
    expect(bumpWorkspaceAccessRevision('nope', { db })).toBeNull()
  })

  it('keeps one workspace out of another', () => {
    const a = seedWorkspace()
    const b = seedWorkspace()
    bumpWorkspaceAccessRevision(a, { db })
    bumpWorkspaceAccessRevision(a, { db })
    expect(readWorkspaceAccessRevision(a, { db })).toBe(2)
    expect(readWorkspaceAccessRevision(b, { db })).toBe(0)
  })
})
