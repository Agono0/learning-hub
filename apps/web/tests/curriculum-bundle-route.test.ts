/**
 * The bundle import route (spec 20.6, LMS-070): the preview writes nothing, the commit creates the
 * course and its run record together, a missing file is a 200 with the file named, and the route
 * refuses an anonymous caller like every other workspace route.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-bundle-route-')), 'b.db')

let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
let route: typeof import('../src/server/handlers/curriculum/import/bundle/route')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
  route = await import('../src/server/handlers/curriculum/import/bundle/route')
})

const files = (extra: { name: string; text: string }[] = []) => [
  {
    name: 'manifest.json',
    text: JSON.stringify({
      course: { title: 'Intro to Statistics', level: 'beginner' },
      units: [{ title: 'Describing data', lessons: ['01-mean.md', '02-median.md'] }],
    }),
  },
  { name: '01-mean.md', text: 'The mean is the sum divided by the count.\n' },
  {
    name: '02-median.md',
    text: '---\ntitle: The median\nestMinutes: 20\n---\nThe middle value.\n',
  },
  ...extra,
]

const post = (json: unknown) =>
  route.POST(owner.request('/api/curriculum/import/bundle', { method: 'POST', json }))

/** The seeded catalog ships courses, so every check is by slug, never by total row count. */
const courseBySlug = (slug = 'intro-to-statistics') =>
  dbm.getDb().select().from(dbm.courses).where(eq(dbm.courses.slug, slug)).all()

const importRuns = () => dbm.getDb().select().from(dbm.courseImports).all()

describe('POST /api/curriculum/import/bundle', () => {
  it('401 without a session', async () => {
    const res = await route.POST(
      new Request('http://localhost:3000/api/curriculum/import/bundle', {
        method: 'POST',
        headers: { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' },
        body: JSON.stringify({ files: files() }),
      }),
    )
    expect(res.status).toBe(401)
  })

  it('previews the units and lessons and writes nothing', async () => {
    const res = await post({
      files: files([{ name: 'notes.md', text: 'Not named in the manifest.' }]),
      dryRun: true,
    })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.ok).toBe(true)
    expect(body.preview.unitCount).toBe(1)
    expect(body.preview.lessonCount).toBe(2)
    expect(body.preview.skippedFiles).toEqual(['notes.md'])
    expect(body.preview.units[0].lessons[1]).toMatchObject({ file: '02-median.md', estMinutes: 20 })
    expect(courseBySlug()).toHaveLength(0)
    expect(importRuns()).toHaveLength(0)
  })

  it('commits the course and one run record', async () => {
    const res = await post({ files: files() })
    const body = await res.json()
    expect(body.ok).toBe(true)
    expect(typeof body.importId).toBe('number')
    expect(body.report.lessons.added).toBe(2)
    expect(courseBySlug()).toHaveLength(1)
    expect(importRuns()).toHaveLength(1)
    const run = importRuns()[0]!
    expect(run.manifestName).toBe('manifest.json')
    expect(run.lessonCount).toBe(2)
    expect(run.unitCount).toBe(1)
    expect(run.courseSlug).toBe('intro-to-statistics')
    expect(run.authorId).toBe(owner.actorId)
  })

  it('imported lessons are drafts: the course is not published', async () => {
    expect(courseBySlug()[0]!.publishedAt).toBeNull()
  })

  it('names the missing file and imports nothing', async () => {
    const res = await post({
      files: [
        {
          name: 'manifest.json',
          text: JSON.stringify({
            course: { title: 'Broken' },
            units: [{ title: 'Unit', lessons: ['01-absent.md'] }],
          }),
        },
      ],
    })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.ok).toBe(false)
    expect(body.errors[0].file).toBe('01-absent.md')
    expect(importRuns()).toHaveLength(1)
  })
})

describe('GET /api/curriculum/import/bundle', () => {
  it('lists the recent runs for the owner', async () => {
    const res = await route.GET(owner.request('/api/curriculum/import/bundle'))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.imports.length).toBeGreaterThanOrEqual(1)
  })
})

describe('the import log belongs to one workspace', () => {
  it('records the importing member\u2019s workspace and shows the run only there', async () => {
    const { makeTestMember } = await import('./helpers/member-session')
    const member = await makeTestMember({ role: 'editor' })
    const other = await makeTestMember({ role: 'editor' })
    const memberFiles = files().map((f) =>
      f.name === 'manifest.json'
        ? { name: f.name, text: f.text.replace('Intro to Statistics', 'Member Statistics') }
        : f,
    )
    const res = await route.POST(
      member.request('/api/curriculum/import/bundle', {
        method: 'POST',
        json: { files: memberFiles },
      }),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { ok: boolean }).ok).toBe(true)

    // The course and its run row land in the importing member's workspace, not the install's.
    const runs = importRuns().filter((run) => run.courseSlug === 'member-statistics')
    expect(runs).toHaveLength(1)
    expect(runs[0]!.workspaceId).toBe(member.workspaceId)
    expect(courseBySlug('member-statistics')[0]!.workspaceId).toBe(member.workspaceId)

    // The member reads their own run; another workspace's member reads none of it.
    const mine = (await (
      await route.GET(member.request('/api/curriculum/import/bundle'))
    ).json()) as { imports: { courseSlug: string }[] }
    expect(mine.imports.map((run) => run.courseSlug)).toContain('member-statistics')
    const theirs = (await (
      await route.GET(other.request('/api/curriculum/import/bundle'))
    ).json()) as { imports: unknown[] }
    expect(theirs.imports).toHaveLength(0)
  })
})
