/**
 * #7074: a course generated from a screen lands in the workspace that generated it.
 *
 * The tree read names a workspace now, so a generated course written with no workspace would vanish
 * from its own author's tree - the scoping would have hidden every new course. This holds the other
 * end of that: generate into a workspace, then read the tree as that workspace and as another, and
 * the course is in one and not the other.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { parseGeneratedCourse } from '@learning-hub/core/curriculum/pedagogy'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-genstamp-')), 'r.db')

let server: typeof import('../src/lib/curriculum-server')
let curriculum: typeof import('@learning-hub/db/repos/curriculum')

beforeAll(async () => {
  curriculum = await import('@learning-hub/db/repos/curriculum')
  server = await import('../src/lib/curriculum-server')
})

const generated = parseGeneratedCourse({
  title: 'Decimals',
  description: 'Tenths and hundredths',
  units: [
    {
      title: 'Tenths',
      lessons: [
        { title: 'One tenth', objective: 'Name one tenth of a whole', bloomVerb: 'identify' },
      ],
    },
  ],
  skills: [],
})

const courseIds = (workspaceId: string | null) =>
  curriculum.listCurriculumTree({ workspaceId }).courseRows.map((r) => r.id)

describe('a generated course belongs to the workspace that generated it', () => {
  it('appears in that workspace tree and in no other', () => {
    const ids = server.insertGeneratedCourse({ workspaceId: 'ws-a' }, generated, 'ann')
    expect(courseIds('ws-a')).toContain(ids.courseId)
    expect(courseIds('ws-b')).not.toContain(ids.courseId)
    expect(courseIds(null)).not.toContain(ids.courseId)
  })

  it('stamps every level it creates, not only the course', () => {
    const ids = server.insertGeneratedCourse({ workspaceId: 'ws-a' }, generated)
    const tree = curriculum.listCurriculumTree({ workspaceId: 'ws-a' })
    expect(tree.trackRows.map((r) => r.id)).toContain(ids.trackId)
    expect(tree.unitRows.map((r) => r.id)).toEqual(expect.arrayContaining(ids.unitIds))
    expect(tree.lessonRows.map((r) => r.id)).toEqual(expect.arrayContaining(ids.lessonIds))
  })
})
