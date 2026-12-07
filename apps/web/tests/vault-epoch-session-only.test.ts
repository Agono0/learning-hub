/**
 * The vault epoch is a session's route in both directions, and a key is told so in the code it can
 * act on.
 *
 * The route asks for `members.remove`, which is the right seat: it is the removal screen. Before
 * this test it also asked a key for `vault.read` through `requireKeyHolds`, and no scope in
 * `packages/core/src/publicapi/scopes.ts` maps to that capability, so every key was refused and the
 * branch was dead while it read as a permission. The refusal is now `session_required`, which says
 * what is true: the payload is this device's own wrap keyed by `deviceId`, and a key has no device.
 *
 * Both halves are proved here, because a refusal on its own does not say whether the gate is the
 * credential or the route: the owner's session must still get through the same `members.remove`
 * seat.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-vault-epoch-')), 'api.db')

const ORIGIN = 'http://localhost:3000'

/** A real key carrying `page:write` and nothing else. No mock: the lookup runs for real. */
let key: RestrictedKey
let owner: TestOwner
let route: typeof import('@/server/handlers/vault/epoch/route')

beforeAll(async () => {
  await import('@learning-hub/db').then((m) =>
    m.initDb({ path: process.env.LEARNING_HUB_DB as string }),
  )
  owner = await makeTestOwner({ origin: ORIGIN })
  key = mintRestrictedKey(owner, { origin: ORIGIN })
  route = await import('@/server/handlers/vault/epoch/route')
})

/** The key's own workspace, which is also the one the owner's session reads below. */
const path = () => `/api/vault/epoch?workspaceId=${key.workspaceId}`

/** Opaque bytes: the route stores the string and never parses it. */
const wrap = { deviceId: 'device-test', wrapped: 'd3JhcHBlZC1rZXktYnl0ZXM=' }

describe('a key', () => {
  it('is refused with session_required, not a capability it could have held', async () => {
    const res = await route.GET(
      new Request(new URL(path(), ORIGIN), { headers: key.headers }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'session_required' })
  })

  it('cannot record a wrap either', async () => {
    const res = await route.POST(
      new Request(new URL('/api/vault/epoch', ORIGIN), {
        method: 'POST',
        headers: { ...key.headers, 'content-type': 'application/json' },
        body: JSON.stringify({ ...wrap, workspaceId: key.workspaceId }),
      }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'session_required' })
  })
})

describe("the owner's session", () => {
  it('passes the members.remove seat and reads the epoch', async () => {
    const res = await route.GET(owner.request(path()))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { currentEpoch: number; thisDevice: unknown }
    expect(typeof body.currentEpoch).toBe('number')
    // No deviceId in the query, so there is no device view to answer.
    expect(body.thisDevice).toBeNull()
  })

  it("records this device's wrap", async () => {
    const res = await route.POST(
      owner.request('/api/vault/epoch', {
        method: 'POST',
        json: { ...wrap, workspaceId: key.workspaceId },
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { epoch: number; created: boolean }
    expect(body.created).toBe(true)
    expect(typeof body.epoch).toBe('number')
  })
})
