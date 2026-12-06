/**
 * The raid bug, reproduced: a member seated in workspace B read workspace A's raid and its result by
 * id, because the route checked a seat in the caller's own workspace. The raid now names its
 * workspace, the seat is checked there, and the member of B is refused while the member of A reads.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  addPageWorkspaceMember,
  createPartyRaid,
  endPartyRaid,
  issueMemberSession,
} from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-raid-xws-')), 'db.sqlite')

const IN_A = 'actor-raid-in-a'
const IN_B = 'actor-raid-in-b'
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

let read: typeof import('@/server/handlers/raids/[id]/route')
let result: typeof import('@/server/handlers/raids/[id]/result/route')
let workspaces: typeof import('@/server/handlers/workspaces/route')

beforeAll(async () => {
  read = await import('@/server/handlers/raids/[id]/route')
  result = await import('@/server/handlers/raids/[id]/result/route')
  workspaces = await import('@/server/handlers/workspaces/route')
})

function asMember(token: string, path: string): Request {
  return new Request(`http://localhost/api/${path}`, {
    headers: {
      cookie: `lh_session=${encodeURIComponent(token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
    },
  })
}

describe('raid reads are scoped to the raid workspace', () => {
  it('refuses a member of another workspace, admits a member of this one, on read and result', async () => {
    const make = async (name: string) => {
      const res = await workspaces.POST(
        new Request('http://localhost/api/workspaces', {
          method: 'POST',
          headers: { ...ownerHeaders(), 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'create', name }),
        }),
      )
      return ((await res.json()) as { workspace: { id: string } }).workspace.id
    }
    const wsA = await make('Raid A')
    const wsB = await make('Raid B')
    addPageWorkspaceMember({ workspaceId: wsA, principalId: IN_A, role: 'viewer' })
    addPageWorkspaceMember({ workspaceId: wsB, principalId: IN_B, role: 'viewer' })
    const tokenA = issueMemberSession({ workspaceId: wsA, principalId: IN_A }).token
    const tokenB = issueMemberSession({ workspaceId: wsB, principalId: IN_B }).token

    const created = createPartyRaid({ target: 100, workspaceId: wsA })
    if (!created.ok) throw new Error('raid not created')
    const id = created.id
    endPartyRaid(id)

    const outsider = await read.GET(asMember(tokenB, `raids/${id}`), ctx(id))
    expect(outsider.status).toBe(403)
    const outsiderResult = await result.GET(asMember(tokenB, `raids/${id}/result`), ctx(id))
    expect(outsiderResult.status).toBe(403)

    const insider = await read.GET(asMember(tokenA, `raids/${id}`), ctx(id))
    expect(insider.status).toBe(200)
    const insiderResult = await result.GET(asMember(tokenA, `raids/${id}/result`), ctx(id))
    expect(insiderResult.status).toBe(200)
  })
})
