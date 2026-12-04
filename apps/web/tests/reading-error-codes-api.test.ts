import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-reading-codes-')), 'test.db')
let detail: typeof import('../src/server/handlers/reading/[id]/route')
let page: typeof import('../src/server/handlers/reading/page/route')
let library: typeof import('../src/server/handlers/reading/route')
beforeAll(async () => {
  detail = await import('../src/server/handlers/reading/[id]/route')
  page = await import('../src/server/handlers/reading/page/route')
  library = await import('../src/server/handlers/reading/route')
})

describe('reading failures carry a code next to the message', () => {
  it('a missing source is 404 with code and the same English error as before', async () => {
    const res = await detail.GET(new Request('http://localhost/api/reading/99999'), {
      params: Promise.resolve({ id: '99999' }),
    })
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'not found', code: 'not_found' })
  })

  it('a thrown ApiError is coded too, and its message is unchanged', async () => {
    const res = await detail.GET(new Request('http://localhost/api/reading/abc'), {
      params: Promise.resolve({ id: 'abc' }),
    })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'invalid id', code: 'invalid_id' })
  })

  it('an unsupported upload is 400 with its own code, distinct from a bad query', async () => {
    const form = new FormData()
    form.append('file', new File(['x'], 'a.exe'))
    const res = await library.POST(
      new Request('http://localhost/api/reading', { method: 'POST', body: form }),
    )
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.code).toBe('unsupported_file_type')
    expect(typeof body.error).toBe('string')
  })
})
