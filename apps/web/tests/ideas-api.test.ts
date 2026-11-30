/**
 * Ideas [id] handler contract: DELETE reports 404 when nothing was deleted
 * (parity with the headless server POST /ideas/delete) and 200 on a real
 * delete. A second delete of the same id is a 404, not a silent ok.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ideas-api-')), 'a.db')

type IdHandler = {
  DELETE: (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>
}
let handler: IdHandler
let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  handler = (await import('../src/server/handlers/ideas/[id]/route')) as unknown as IdHandler
  db = await import('@learning-hub/db')
})

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const del = (id: string) =>
  handler.DELETE(new Request(`http://localhost/api/ideas/${id}`, { method: 'DELETE' }), ctx(id))

describe('ideas/[id] DELETE', () => {
  it('returns 404 for a missing idea', async () => {
    const res = await del('9999')
    expect(res.status).toBe(404)
    const body = (await res.json()) as { error?: string }
    expect(body.error).toBe('not found')
  })

  it('deletes an existing idea and returns ok, then 404s on a repeat', async () => {
    const idea = db.createIdea({ title: 'delete me' })
    const res = await del(String(idea.id))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok?: boolean }
    expect(body.ok).toBe(true)
    expect(db.getIdea(idea.id)).toBeNull()

    const again = await del(String(idea.id))
    expect(again.status).toBe(404)
  })
})
