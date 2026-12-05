import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capture-cid-')), 'test.db')
let route: typeof import('../src/server/handlers/hud/capture/route')
beforeAll(async () => {
  await import('@learning-hub/db')
  route = await import('../src/server/handlers/hud/capture/route')
})
const post = (body: unknown, headers: Record<string, string> = {}) =>
  route.POST(
    new Request('http://localhost/api/hud/capture', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
  )

describe('POST /api/hud/capture idempotency', () => {
  it('a repeat with the same x-client-id returns the stored capture', async () => {
    const first = await (await post({ text: 'queued offline' }, { 'x-client-id': 'o-1' })).json()
    const second = await (await post({ text: 'queued offline' }, { 'x-client-id': 'o-1' })).json()
    expect(first.duplicate).toBeUndefined()
    expect(second.duplicate).toBe(true)
    expect(second.capture.id).toBe(first.capture.id)
  })
  it('a body clientId works and a capture without one is always new', async () => {
    const a = await (await post({ text: 'b', clientId: 'o-2' })).json()
    const b = await (await post({ text: 'b', clientId: 'o-2' })).json()
    expect(b.duplicate).toBe(true)
    expect(b.capture.id).toBe(a.capture.id)
    const c = await (await post({ text: 'plain' })).json()
    const d = await (await post({ text: 'plain' })).json()
    expect(d.capture.id).not.toBe(c.capture.id)
  })
})
