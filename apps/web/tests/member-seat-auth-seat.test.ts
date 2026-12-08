/**
 * Two members, one install: `GET /api/auth/seat` answers the caller's own seat and nothing else.
 *
 * The settings page has to know the seat before it mounts a panel, and six of its panels call
 * endpoints that admit no member session. This route is the permitted read that replaces gating
 * them on the first refusal, so it is the one route every member session is expected to reach.
 *
 * The assertion that matters is not "a member is admitted". It is that the body carries one key,
 * `seat`, and that two different members of the same install get **the same bytes** - no actor id,
 * no workspace, no capability list, nothing that would let one member read anything about another.
 * A profile field added here later would break that equality, which is why it is written down.
 *
 * The row for this route in `scripts/seat-surface-baseline.json` names this file as its `case`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-seat-read-')), 'seat.db')

const ORIGIN = 'http://localhost:3000'
const MEMBER_A = 'actor-seat-read-a'
const MEMBER_B = 'actor-seat-read-b'

let owner: TestOwner
let tokenA: string
let tokenB: string
let seat: typeof import('@/server/handlers/auth/seat/route')

const member = (token: string) =>
  new Request(`${ORIGIN}/api/auth/seat`, {
    headers: {
      cookie: `lh_session=${encodeURIComponent(token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
    },
  })

const read = async (token: string) => {
  const res = await seat.GET(member(token))
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  seat = await import('@/server/handlers/auth/seat/route')

  const workspaces = await import('@/server/handlers/workspaces/route')
  const created = await workspaces.POST(
    owner.request('/api/workspaces', { method: 'POST', json: { action: 'create', name: 'Shared' } }),
  )
  const workspaceId = ((await created.json()) as { workspace: { id: string } }).workspace.id

  addPageWorkspaceMember({ workspaceId, principalId: MEMBER_A, role: 'editor' })
  addPageWorkspaceMember({ workspaceId, principalId: MEMBER_B, role: 'editor' })
  tokenA = issueMemberSession({ workspaceId, principalId: MEMBER_A }).token
  tokenB = issueMemberSession({ workspaceId, principalId: MEMBER_B }).token
})

describe('member seat: GET /api/auth/seat answers one key and nothing about anyone else', () => {
  it('answers the owner `owner`', async () => {
    const res = await seat.GET(owner.request('/api/auth/seat'))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ seat: 'owner' })
  })

  it('answers a member `member`, with exactly one key', async () => {
    const a = await read(tokenA)
    expect(a.status).toBe(200)
    expect(Object.keys(a.body)).toEqual(['seat'])
    expect(a.body.seat).toBe('member')
  })

  it('gives two members of the same install the same bytes, so neither is distinguishable through it', async () => {
    const a = await read(tokenA)
    const b = await read(tokenB)
    expect(b.status).toBe(200)
    expect(b.body).toEqual(a.body)
    const bytes = JSON.stringify(b.body)
    expect(bytes).not.toContain(MEMBER_A)
    expect(bytes).not.toContain(MEMBER_B)
    expect(bytes).not.toContain('workspace')
    expect(bytes).not.toContain('capabilit')
  })
})
