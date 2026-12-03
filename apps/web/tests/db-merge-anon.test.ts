/** An anonymous caller is refused before the body is read, so a bad body cannot probe the schema. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'db-merge-anon-')), 'db.sqlite')

it('answers 401, not 400, to an anonymous merge with a malformed body', async () => {
  const { POST } = await import('@/server/handlers/databases/[id]/merge/route')
  const res = await POST(
    new Request('http://localhost/api/databases/x/merge?workspaceId=y', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"nope":1}',
    }),
    { params: Promise.resolve({ id: 'x' }) },
  )
  expect(res.status).toBe(401)
})
