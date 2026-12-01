/** The headless host must not bypass the course-delete guard (LMS-183). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-delete-server-')), 'db.sqlite')
let handler: (typeof import('../../../apps/server/src/routes/curriculum').curriculumRoutes)[number]['handler']
let db: typeof import('../src/index')
let trackId: number
beforeAll(async () => {
  db = await import('../src/index')
  trackId = db
    .getDb()
    .insert(db.tracks)
    .values({ title: 'Delete tests', slug: 'delete-tests' })
    .returning()
    .get()!.id
  const routes = await import('../../../apps/server/src/routes/curriculum')
  handler = routes.curriculumRoutes.find(
    (route) => route.path === '/curriculum/course/delete',
  )!.handler
})
it('names a certificate refusal and keeps the row', async () => {
  const client = db.getDb()
  const id = client
    .insert(db.courses)
    .values({ trackId, title: 'Kept', slug: 'kept', order: 1 })
    .returning()
    .get()!.id
  client
    .insert(db.certificates)
    .values({ courseId: id, code: 'keep-cert', issuedAt: '2026-01-01', snapshot: {} })
    .run()
  await expect(
    handler(
      {} as IncomingMessage,
      {} as ServerResponse,
      new URL(`http://x/curriculum/course/delete?id=${id}`),
    ),
  ).rejects.toMatchObject({ status: 409, detail: { reasons: ['certificates'] } })
  expect(db.lifecycleOf(id)).not.toBeNull()
})
it('deletes an empty course and returns the zero-record confirmation', async () => {
  const client = db.getDb()
  const id = client
    .insert(db.courses)
    .values({ trackId, title: 'Empty', slug: 'empty', order: 2 })
    .returning()
    .get()!.id
  let status = 0
  let body = ''
  const response = {
    writeHead(code: number) {
      status = code
      return this
    },
    end(data: string) {
      body = data
    },
    setHeader() {},
  } as unknown as ServerResponse
  await handler(
    {} as IncomingMessage,
    response,
    new URL(`http://x/curriculum/course/delete?id=${id}`),
  )
  expect(status).toBe(200)
  expect(JSON.parse(body)).toMatchObject({ ok: true, summary: { learners: 0, certificates: 0 } })
  expect(db.lifecycleOf(id)).toBeNull()
})
