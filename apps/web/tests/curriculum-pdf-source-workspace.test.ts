/**
 * The course-from-a-PDF path reads the source in the caller's own workspace (#5056).
 *
 * `POST /api/curriculum` with a `pdfId` passed `{ workspaceId }` to `getSource` and no line in the
 * file defined that identifier, so the request threw a ReferenceError once it got past the AI setup
 * check - a 500 for every input that named a PDF. The route now derives the workspace the way the
 * reading routes do, from the principal.
 *
 * The AI provider is the one thing stubbed here, because the route asks for a client before it
 * reaches the source read and no provider exists in a test. Everything else is real: the owner's
 * session, the real handler, the real source lookup.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-curriculum-pdf-')), 'c.db')

vi.mock('@/lib/ai', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    requireAI: async () => ({ generateJSON: async () => ({ tracks: [] }) }),
  }
})

let owner: TestOwner
let route: typeof import('@/server/handlers/curriculum/route')

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  route = await import('@/server/handlers/curriculum/route')
  owner = await makeTestOwner()
})

describe('POST /api/curriculum with a pdfId', () => {
  it('answers that the source is missing instead of throwing', async () => {
    const res = await route.POST(
      owner.request('/api/curriculum', { method: 'POST', json: { pdfId: 987654 } }),
    )
    // Before the fix this was a 500: `workspaceId` was undefined and the handler threw.
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ error: 'source not found' })
  })
})
