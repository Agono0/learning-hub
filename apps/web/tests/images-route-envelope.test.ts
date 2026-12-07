/**
 * `/api/images/[id]` is a raw-bytes route that now goes through `withRoute` (T4).
 *
 * TD-08 keeps the bytes out of a JSON envelope. `withRoute` does not wrap a body - it returns the
 * handler's Response untouched - so the point of this test is that the raw answers are byte-for-byte
 * what they were, while an unexpected throw inside the route comes back through the shared envelope
 * instead of escaping as a raw message. Before the wrap this route was one of three handlers no
 * sweep could see and the only one that could throw with nothing between it and the caller.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-images-env-')), 'a.db')

const EXPLODES_AT = 13
vi.mock('@learning-hub/db/repos/images', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@learning-hub/db/repos/images')>()
  return {
    ...actual,
    getImage: (id: number) => {
      if (id === EXPLODES_AT) throw new Error('store failed: /srv/secret/volume/images.db')
      return actual.getImage(id)
    },
  }
})

const url = (p: string) => `http://localhost${p}`
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

async function route() {
  return (await import('@/server/handlers/images/[id]/route')).GET
}

describe('/api/images/[id] after the wrap', () => {
  it('still answers a missing image as plain text, not as a JSON envelope', async () => {
    const GET = await route()
    const res = await GET(
      new Request(url('/api/images/999999'), { headers: ownerHeaders() }),
      ctx('999999'),
    )
    expect(res.status).toBe(404)
    expect(res.headers.get('content-type') ?? '').toMatch(/^text\/plain/)
    expect(await res.text()).toBe('not found')
  })

  it('still refuses without a principal, in the same envelope body the wrapper produces', async () => {
    const GET = await route()
    const res = await GET(new Request(url('/api/images/1')), ctx('1'))
    expect(res.status).toBe(401)
    const body = (await res.json()) as { error?: string }
    expect(typeof body.error).toBe('string')
  })

  it('returns a throw inside the route through the envelope, with no raw message', async () => {
    const GET = await route()
    const res = await GET(
      new Request(url(`/api/images/${EXPLODES_AT}`), { headers: ownerHeaders() }),
      ctx(String(EXPLODES_AT)),
    )
    expect(res.status).toBe(500)
    const body = (await res.json()) as { error?: string }
    expect(body.error).toBe('Internal error')
    expect(JSON.stringify(body)).not.toContain('secret')
    expect(JSON.stringify(body)).not.toContain('images.db')
  })
})
