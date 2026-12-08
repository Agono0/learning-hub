import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  createIdea,
  createIdeaLink,
  deleteIdea,
  ideaSearch,
  IdeaLinkError,
  initDb,
  listIdeaLinks,
  listPromotedProjects,
  setDb,
  updateIdea,
  type LearningHubDB,
  INSTALL_CONTENT_SCOPE,
} from '../src/index'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { ideaLinkIntegrityMigration } from '../src/migrations/361-idea-link-integrity'
import { ideasProjectIndexMigration } from '../src/migrations/362-ideas-project-index'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

let testDb: LearningHubDB

beforeAll(async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'lh-idea-links-'))
  testDb = await initDb({ path: join(tmp, 'idea-links.db') })
  setDb(testDb)
})

afterAll(() => {
  // the temp database is left to the OS, like the sibling repo suites
})

describe('createIdeaLink guards (IDE-106)', () => {
  it('refuses a link from an idea to itself', () => {
    const a = createIdea(INSTALL_CONTENT_SCOPE, { title: 'solo' })
    expect(() => createIdeaLink({ fromIdeaId: a.id, toIdeaId: a.id })).toThrow(IdeaLinkError)
    try {
      createIdeaLink({ fromIdeaId: a.id, toIdeaId: a.id })
    } catch (e) {
      expect((e as IdeaLinkError).code).toBe('self')
    }
    expect(listIdeaLinks({ ideaId: a.id })).toEqual([])
  })

  it('refuses an endpoint that is not an idea and writes nothing', () => {
    const a = createIdea(INSTALL_CONTENT_SCOPE, { title: 'real' })
    for (const [from, to] of [
      [a.id, 987654],
      [987654, a.id],
    ] as const) {
      try {
        createIdeaLink({ fromIdeaId: from, toIdeaId: to })
        throw new Error('expected a refusal')
      } catch (e) {
        expect(e).toBeInstanceOf(IdeaLinkError)
        expect((e as IdeaLinkError).code).toBe('missing')
      }
    }
    expect(listIdeaLinks({ ideaId: a.id })).toEqual([])
  })

  it('returns the existing link for the same pair and type, and keeps a different type', () => {
    const a = createIdea(INSTALL_CONTENT_SCOPE, { title: 'one' })
    const b = createIdea(INSTALL_CONTENT_SCOPE, { title: 'two' })
    const first = createIdeaLink({ fromIdeaId: a.id, toIdeaId: b.id, context: 'because' })
    const again = createIdeaLink({ fromIdeaId: a.id, toIdeaId: b.id, context: 'ignored' })
    expect(again.id).toBe(first.id)
    expect(again.context).toBe('because')
    const other = createIdeaLink({ fromIdeaId: a.id, toIdeaId: b.id, type: 'supports' })
    expect(other.id).not.toBe(first.id)
    const reverse = createIdeaLink({ fromIdeaId: b.id, toIdeaId: a.id })
    expect(reverse.id).not.toBe(first.id)
    expect(listIdeaLinks({ ideaId: a.id })).toHaveLength(3)
  })

  it('deleting an idea removes its links, so the pair can be linked again', () => {
    const a = createIdea(INSTALL_CONTENT_SCOPE, { title: 'keep' })
    const b = createIdea(INSTALL_CONTENT_SCOPE, { title: 'drop' })
    createIdeaLink({ fromIdeaId: a.id, toIdeaId: b.id })
    expect(deleteIdea(b.id)).toBe(true)
    expect(listIdeaLinks({ ideaId: a.id })).toEqual([])
  })
})

describe('idea search covers tags (IDE-112)', () => {
  it('finds an idea by a tag that is in neither its title nor its content', () => {
    const tagged = createIdea(INSTALL_CONTENT_SCOPE, { title: 'plain title', content: 'plain body', tags: ['spaced-rep'] })
    createIdea(INSTALL_CONTENT_SCOPE, { title: 'other', content: 'other body', tags: ['unrelated'] })
    const hits = ideaSearch('spaced-rep')
    expect(hits.map((h) => h.id)).toEqual([tagged.id])
  })

  it('matches part of a tag, and a quote in a tag does not break the query', () => {
    const t = createIdea(INSTALL_CONTENT_SCOPE, { title: 'quoted', tags: ['say "hi"'] })
    expect(ideaSearch('say "hi').map((h) => h.id)).toContain(t.id)
    expect(ideaSearch('spaced').length).toBeGreaterThan(0)
  })
})

describe('listPromotedProjects (IDE-121)', () => {
  it('lists a promoted project with its source idea, newest first', () => {
    const a = createIdea(INSTALL_CONTENT_SCOPE, { title: 'promote me', tags: ['x'] })
    const b = createIdea(INSTALL_CONTENT_SCOPE, { title: 'and me' })
    updateIdea(a.id, { promote: true }, { now: new Date('2026-01-01T00:00:00Z') })
    updateIdea(b.id, { promote: true }, { now: new Date('2026-01-02T00:00:00Z') })
    const list = listPromotedProjects({ workspaceId: null })
    const ours = list.filter((p) => p.idea?.id === a.id || p.idea?.id === b.id)
    expect(ours).toHaveLength(2)
    expect(ours[0]!.project.id).toBeGreaterThan(ours[1]!.project.id)
    expect(ours.find((p) => p.idea?.id === a.id)!.idea).toEqual({
      id: a.id,
      title: 'promote me',
      tags: ['x'],
    })
  })

  it('keeps a project whose idea was deleted, with idea null', () => {
    const a = createIdea(INSTALL_CONTENT_SCOPE, { title: 'ephemeral' })
    const { project } = updateIdea(a.id, { promote: true })
    deleteIdea(a.id)
    const row = listPromotedProjects({ workspaceId: null }).find((p) => p.project.id === project!.id)
    expect(row).toBeDefined()
    expect(row!.idea).toBeNull()
  })

  it('does not list a project that has no source idea', () => {
    const before = listPromotedProjects({ workspaceId: null }).length
    testDb.$client
      .prepare(
        "INSERT INTO projects (title, status, milestones, created_at) VALUES ('loose', 'active', '[]', 'x')",
      )
      .run()
    expect(listPromotedProjects({ workspaceId: null })).toHaveLength(before)
  })
})

describe('migrations 361 and 362', () => {
  const raw = () => {
    const db = new Database(':memory:')
    db.exec(`CREATE TABLE ideas (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER);
      CREATE TABLE projects (id INTEGER PRIMARY KEY AUTOINCREMENT, idea_id INTEGER);
      CREATE TABLE idea_links (id INTEGER PRIMARY KEY AUTOINCREMENT, from_idea_id INTEGER NOT NULL,
        to_idea_id INTEGER NOT NULL, type TEXT NOT NULL DEFAULT 'related', context TEXT, created_at TEXT);
      INSERT INTO ideas DEFAULT VALUES; INSERT INTO ideas DEFAULT VALUES;
      INSERT INTO idea_links (from_idea_id, to_idea_id, type, context) VALUES
        (1, 2, 'related', 'oldest'), (1, 2, 'related', 'dupe'), (1, 2, 'supports', 'other type'),
        (2, 2, 'related', 'self');`)
    return db
  }

  it('361 drops self links and later duplicates, keeps the oldest, and runs twice', () => {
    const db = raw()
    const ctx = createMigrationContext(db as unknown as RawSqliteHandle)
    ideaLinkIntegrityMigration.up(ctx)
    ideaLinkIntegrityMigration.up(ctx)
    const rows = db.prepare('SELECT context FROM idea_links ORDER BY id').all()
    expect(rows).toEqual([{ context: 'oldest' }, { context: 'other type' }])
    expect(() =>
      db
        .prepare("INSERT INTO idea_links (from_idea_id, to_idea_id, type) VALUES (1, 2, 'related')")
        .run(),
    ).toThrow(/UNIQUE/)
  })

  it('361 is a no-op on a database without the table', () => {
    const db = new Database(':memory:')
    const ctx = createMigrationContext(db as unknown as RawSqliteHandle)
    expect(() => ideaLinkIntegrityMigration.up(ctx)).not.toThrow()
  })

  it('362 creates both indexes once', () => {
    const db = raw()
    const ctx = createMigrationContext(db as unknown as RawSqliteHandle)
    ideasProjectIndexMigration.up(ctx)
    ideasProjectIndexMigration.up(ctx)
    const names = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'index' AND name IN ('ideas_project_idx','projects_idea_idx')",
      )
      .all()
    expect(names).toHaveLength(2)
  })

  it('take ids 361 and 362 and keep the registry in order', () => {
    expect(ideaLinkIntegrityMigration.id).toBe(361)
    expect(ideasProjectIndexMigration.id).toBe(362)
    expect(MIGRATIONS).toContain(ideaLinkIntegrityMigration)
    expect(MIGRATIONS).toContain(ideasProjectIndexMigration)
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  })
})
