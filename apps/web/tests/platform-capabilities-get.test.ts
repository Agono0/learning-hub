/**
 * GET /api/platform/capabilities?action=link-actions (#5186).
 *
 * The links panel asks for its actions on mount with no payload at all. That used to be a POST,
 * which the render harness reads as a write and fails as undeclared. A read that carries nothing
 * belongs on the read path, so it is a GET and the POST stays for the previews that do carry data.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

let H: { get: typeof import('@/server/handlers/platform/capabilities/route').GET }

beforeAll(async () => {
  H = { get: (await import('@/server/handlers/platform/capabilities/route')).GET }
})

const URL_ = 'http://localhost/api/platform/capabilities'

describe('/api/platform/capabilities link actions', () => {
  it('answers the actions over GET, with no body', async () => {
    const res = await H.get(new Request(`${URL_}?action=link-actions`, { headers: ownerHeaders() }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; actions: { id: string }[] }
    expect(body.ok).toBe(true)
    expect(Array.isArray(body.actions)).toBe(true)
    expect(body.actions.length).toBeGreaterThan(0)
  })

  it('still refuses without a principal', async () => {
    const res = await H.get(new Request(`${URL_}?action=link-actions`))
    expect(res.status).toBe(401)
  })
})
