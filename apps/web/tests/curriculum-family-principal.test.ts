/**
 * Every /api/curriculum method establishes its caller before it touches a row.
 *
 * The static inventory read guard=0 on 21 of these routes, and that signal cannot tell a route
 * that is open from one that refuses a line later through a shared helper. So this test was run
 * against unchanged code first: the pairs it fails are the ones that answered an unidentified
 * caller. A method that returns anything but 401 with no credentials is a hole.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-curriculum-family-')), 'api.db')

type Handler = (req: Request, ctx?: unknown) => Promise<Response>

const ROUTES: [string, string][] = [
  ['curriculum', 'GET'],
  ['curriculum', 'PATCH'],
  ['curriculum', 'POST'],
  ['curriculum/accommodations', 'GET'],
  ['curriculum/accommodations', 'POST'],
  ['curriculum/announcements', 'GET'],
  ['curriculum/announcements', 'POST'],
  ['curriculum/assignments', 'GET'],
  ['curriculum/assignments', 'POST'],
  ['curriculum/banks', 'GET'],
  ['curriculum/banks', 'POST'],
  ['curriculum/banks/[id]', 'GET'],
  ['curriculum/banks/[id]', 'POST'],
  ['curriculum/certificate-check', 'GET'],
  ['curriculum/certificate-lifecycle', 'GET'],
  ['curriculum/certificate-lifecycle', 'POST'],
  ['curriculum/completion-audits', 'GET'],
  ['curriculum/completion-audits', 'POST'],
  ['curriculum/course-lifecycle', 'DELETE'],
  ['curriculum/course-lifecycle', 'GET'],
  ['curriculum/course-lifecycle', 'POST'],
  ['curriculum/courses', 'GET'],
  ['curriculum/courses/[id]', 'DELETE'],
  ['curriculum/courses/[id]', 'GET'],
  ['curriculum/courses/[id]/bank', 'DELETE'],
  ['curriculum/courses/[id]/bank', 'GET'],
  ['curriculum/courses/[id]/bank', 'POST'],
  ['curriculum/courses/[id]/certificate', 'GET'],
  ['curriculum/courses/[id]/certificate', 'POST'],
  ['curriculum/courses/[id]/exam', 'GET'],
  ['curriculum/courses/[id]/exam', 'POST'],
  ['curriculum/courses/[id]/export', 'GET'],
  ['curriculum/courses/[id]/log', 'GET'],
  ['curriculum/enrolments', 'GET'],
  ['curriculum/enrolments', 'POST'],
  ['curriculum/exam', 'GET'],
  ['curriculum/exam', 'POST'],
  ['curriculum/exam-attempts', 'GET'],
  ['curriculum/exam-attempts', 'POST'],
  ['curriculum/exam/simulator', 'GET'],
  ['curriculum/exam/simulator', 'POST'],
  ['curriculum/extensions', 'GET'],
  ['curriculum/extensions', 'POST'],
  ['curriculum/glossary', 'GET'],
  ['curriculum/gradebook', 'GET'],
  ['curriculum/gradebook', 'POST'],
  ['curriculum/grading', 'GET'],
  ['curriculum/grading', 'POST'],
  ['curriculum/graph/dependencies', 'DELETE'],
  ['curriculum/graph/dependencies', 'GET'],
  ['curriculum/graph/dependencies', 'POST'],
  ['curriculum/graph/remedial', 'GET'],
  ['curriculum/graph/remedial', 'POST'],
  ['curriculum/import', 'POST'],
  ['curriculum/import/bundle', 'GET'],
  ['curriculum/import/bundle', 'POST'],
  ['curriculum/learner-export', 'GET'],
  ['curriculum/learner-export', 'POST'],
  ['curriculum/learner-record', 'GET'],
  ['curriculum/learner-record', 'POST'],
  ['curriculum/lessons/[id]', 'GET'],
  ['curriculum/lessons/[id]', 'POST'],
  ['curriculum/marks', 'GET'],
  ['curriculum/marks', 'POST'],
  ['curriculum/moderation', 'GET'],
  ['curriculum/moderation', 'POST'],
  ['curriculum/my-certificates', 'GET'],
  ['curriculum/pace', 'GET'],
  ['curriculum/pass-mark', 'GET'],
  ['curriculum/pass-mark', 'POST'],
  ['curriculum/practice', 'POST'],
  ['curriculum/prompt', 'GET'],
  ['curriculum/prompt', 'POST'],
  ['curriculum/recertification', 'GET'],
  ['curriculum/recertification', 'POST'],
  ['curriculum/result', 'GET'],
  ['curriculum/skills', 'GET'],
  ['curriculum/skills/weakness-v2', 'GET'],
  ['curriculum/skills/weakness-v2', 'POST'],
  ['curriculum/stages/[id]', 'PATCH'],
  ['curriculum/submissions', 'GET'],
  ['curriculum/submissions', 'POST'],
  ['curriculum/teaching', 'GET'],
  ['curriculum/teaching', 'POST'],
]

const ctx = { params: Promise.resolve({ id: '1' }) }

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

describe('the curriculum family without a principal', () => {
  for (const [path, method] of ROUTES) {
    it(`${method} /api/${path} refuses an unauthenticated caller`, async () => {
      const mod = (await import(`@/server/handlers/${path}/route`)) as unknown as Record<
        string,
        Handler | undefined
      >
      const handler = mod[method]
      expect(handler, `${path} exports ${method}`).toBeTypeOf('function')
      const req = new Request(`http://localhost:3000/api/${path.replace('[id]', '1')}`, {
        method,
        headers: {
          host: 'localhost:3000',
          'sec-fetch-site': 'same-origin',
          'content-type': 'application/json',
        },
        body: method === 'GET' || method === 'DELETE' ? undefined : JSON.stringify({}),
      })
      const res = await handler!(req, ctx)
      expect(res.status).toBe(401)
      const body = (await res.json()) as { code?: string; ok?: boolean }
      expect(body.code === 'auth_required' || body.ok === false, JSON.stringify(body)).toBe(true)
    })
  }
})
