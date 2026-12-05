/**
 * /api/courses/teaching GET: the systems the panel lists, and the staff answer the panel reads to
 * decide whether the course-system selector is reachable (the same check its POST enforces).
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-teachsys-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/courses/teaching/route')

const get = async () =>
  (await (await R.GET(new Request('http://x/api/courses/teaching?courseId=1'))).json()) as {
    ok: boolean
    canManage: boolean
    systems: { id: string }[]
    course: { systemId: string | null }
  }

beforeAll(async () => {
  R = await import('../src/server/handlers/courses/teaching/route')
})

describe('the teaching system panel', () => {
  it('lists the systems, so the branch loads instead of failing on a missing module', async () => {
    const body = await get()
    expect(body.ok).toBe(true)
    expect(body.systems.length).toBeGreaterThan(0)
  })

  it('reports the staff answer that enables the selector for course staff', async () => {
    const body = await get()
    expect(body.canManage).toBe(true)
  })
})
