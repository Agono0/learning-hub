/**
 * Course owner (REL-1908): `courses.owner_actor_id` is written by every insert path, and the deletion
 * pause reads it. A course made before the column has NULL, which is "unowned", and never pauses.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

import {
  accountHoldings,
  authoringLog,
  copyCourse,
  courses,
  enrollments,
  importCurriculum,
  initDb,
  setDb,
  tracks,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-course-owner-')), 'd.db') })
  setDb(db)
})

function ownerOf(id: number): string | null {
  return (
    db
      .select({ o: courses.ownerActorId })
      .from(courses)
      .all()
      .find(() => true) &&
    (
      db.$client.prepare('SELECT owner_actor_id AS o FROM courses WHERE id = ?').get(id) as {
        o: string | null
      }
    ).o
  )
}

function makeCourse(owner: string | null, title: string): number {
  const track = db
    .insert(tracks)
    .values({ title: `t-${title}` })
    .returning({ id: tracks.id })
    .all()[0]!
  return db
    .insert(courses)
    .values({ trackId: track.id, title, ownerActorId: owner })
    .returning({ id: courses.id })
    .all()[0]!.id
}

describe('every insert path names the owner when a verified actor is given', () => {
  it('importCurriculum (curriculum.ts) writes it on create and leaves it on update', () => {
    const spec = {
      slug: 'owner-import',
      title: 'Owner import',
      units: [],
      skills: [],
      modules: [],
      projects: [],
    } as unknown as Parameters<typeof importCurriculum>[0]
    importCurriculum({ workspaceId: null }, spec, undefined, 'acct-importer')
    const row = db.$client
      .prepare("SELECT id, owner_actor_id AS o FROM courses WHERE slug = 'owner-import'")
      .get() as {
      id: number
      o: string | null
    }
    expect(row.o).toBe('acct-importer')
    importCurriculum({ workspaceId: null }, spec, undefined, 'acct-someone-else')
    expect(ownerOf(row.id)).toBe('acct-importer')
  })

  it('copyCourse (lifecycle.ts) writes the copier, and ignores the free-text `by` label', () => {
    const source = makeCourse('acct-source-owner', 'copy-source')
    const res = copyCourse({ workspaceId: null }, source, { by: 'self', actorId: 'acct-copier' })
    expect(res.ok).toBe(true)
    const id = (res as { courseId?: number; id?: number }).courseId ?? (res as { id?: number }).id!
    expect(ownerOf(id)).toBe('acct-copier')
    const source2 = makeCourse('acct-source-owner', 'copy-source-two')
    const labelOnly = copyCourse({ workspaceId: null }, source2, { by: 'acct-forged' })
    const id2 =
      (labelOnly as { courseId?: number; id?: number }).courseId ??
      (labelOnly as { id?: number }).id!
    expect(ownerOf(id2)).toBeNull()
  })

  it('every course-insert call in source passes an owner (a fourth site fails here)', async () => {
    const { readFileSync, readdirSync, statSync } = await import('node:fs')
    const root = join(__dirname, '..', '..', '..')
    const hits: string[] = []
    let sites = 0
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        if (name === 'node_modules' || name === 'tests' || name.startsWith('.') || name === 'dist')
          continue
        const p = join(dir, name)
        if (statSync(p).isDirectory()) walk(p)
        else if (/\.tsx?$/.test(name)) {
          const src = readFileSync(p, 'utf8')
          const re = /\.insert\(courses\)\s*\.values\(([\s\S]*?)\)\s*\.returning/g
          for (let m = re.exec(src); m; m = re.exec(src)) {
            sites += 1
            if (!/ownerActorId/.test(m[1]!)) hits.push(p.replace(root, ''))
          }
        }
      }
    }
    walk(join(root, 'packages'))
    walk(join(root, 'apps'))
    expect(sites).toBeGreaterThanOrEqual(3)
    expect(hits).toEqual([])
  })
})

describe('the deletion pause reads the owner', () => {
  const learner = (courseId: number, who: string) =>
    db
      .insert(enrollments)
      .values({ courseId, userId: who, state: 'active' } as never)
      .run()

  it('counts an owned course with learners and no co-author', () => {
    const id = makeCourse('acct-owner-a', 'owned-a')
    learner(id, 'learner-1')
    expect(
      accountHoldings({ accountId: 'acct-owner-a', alias: 'x' }).coursesWithLearnersNoCoAuthor,
    ).toBe(1)
  })

  it('does not count it once another account is a co-author', () => {
    const id = makeCourse('acct-owner-b', 'owned-b')
    learner(id, 'learner-1')
    db.insert(authoringLog)
      .values({ courseId: id, actorId: 'acct-co', action: 'updated', at: '2026-12-06' })
      .run()
    expect(
      accountHoldings({ accountId: 'acct-owner-b', alias: 'x' }).coursesWithLearnersNoCoAuthor,
    ).toBe(0)
  })

  it('does not count a course with no learners, nor a course with no owner', () => {
    makeCourse('acct-owner-c', 'owned-c-empty')
    const legacy = makeCourse(null, 'legacy')
    learner(legacy, 'learner-1')
    expect(
      accountHoldings({ accountId: 'acct-owner-c', alias: 'x' }).coursesWithLearnersNoCoAuthor,
    ).toBe(0)
    expect(accountHoldings({ accountId: 'null', alias: 'x' }).coursesWithLearnersNoCoAuthor).toBe(0)
  })
})
