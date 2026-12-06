/**
 * POST /api/curriculum with a `pdfId` looks the source up in the caller's workspace. The call reads
 * the workspace from a name the handler never declared, so a request that names a source did not
 * reach the lookup at all. A source that does not exist must answer 404 "source not found"; the
 * model is stubbed so the request gets as far as that lookup, as it does on an install with a
 * provider configured.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-curriculum-pdf-')), 'a.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))
vi.mock('@/lib/ai', async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  requireAI: async () => ({}),
}))

type Handler = { POST: (req: Request) => Promise<Response> }
let curriculum: Handler

beforeAll(async () => {
  curriculum = await import('../src/server/handlers/curriculum/route')
})

describe('curriculum generate from a source', () => {
  it('answers 404 for a source that is not in the caller workspace', async () => {
    const res = await curriculum.POST(
      new Request('http://localhost/api/curriculum', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ pdfId: 987654 }),
      }),
    )
    expect(res.status).toBe(404)
    expect(((await res.json()) as { error?: string }).error).toBe('source not found')
  })
})
