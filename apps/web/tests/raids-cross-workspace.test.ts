/**
 * The raid bug, reproduced: a member seated in workspace B read workspace A's raid and its result by
 * id, because the route checked a seat in the caller's own workspace. The raid now names its
 * workspace, the seat is checked there, and the member of B is refused while the member of A reads.
 *
 * The writes had the other half of the same defect (#2832): join and leave asked for the capability
 * and never admitted a member at all, so a member seated in the raid's own workspace could read it
 * and not join it. They now take the same member path, and the seat is checked in the raid's
 * workspace, so a member of A joins while a member of B is refused.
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
const EDITOR_A = 'actor-raid-editor-a'
const EDITOR_B = 'actor-raid-editor-b'
const VIEWER_A = 'actor-raid-viewer-a'
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

let read: typeof import('@/server/handlers/raids/[id]/route')
let result: typeof import('@/server/handlers/raids/[id]/result/route')
let joinRoute: typeof import('@/server/handlers/raids/[id]/join/route')
let leaveRoute: typeof import('@/server/handlers/raids/[id]/leave/route')
let workspaces: typeof import('@/server/handlers/workspaces/route')

beforeAll(async () => {
  read = await import('@/server/handlers/raids/[id]/route')
  result = await import('@/server/handlers/raids/[id]/result/route')
  joinRoute = await import('@/server/handlers/raids/[id]/join/route')
  leaveRoute = await import('@/server/handlers/raids/[id]/leave/route')
  workspaces = await import('@/server/handlers/workspaces/route')
})

function asMember(token: string, path: string, method = 'GET'): Request {
  return new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      cookie: `lh_session=${encodeURIComponent(token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      ...(method === 'GET' ? {} : { 'content-type': 'application/json' }),
    },
    ...(method === 'GET' ? {} : { body: '{}' }),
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

describe('raid writes take the same seat as the reads', () => {
  it('lets a seated member join and leave, and refuses a member of another workspace', async () => {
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
    const wsA = await make('Raid Writes A')
    const wsB = await make('Raid Writes B')
    // `editor` holds `content.edit`; a `viewer` seat reads the raid and may not write to it.
    addPageWorkspaceMember({ workspaceId: wsA, principalId: EDITOR_A, role: 'editor' })
    addPageWorkspaceMember({ workspaceId: wsB, principalId: EDITOR_B, role: 'editor' })
    addPageWorkspaceMember({ workspaceId: wsA, principalId: VIEWER_A, role: 'viewer' })
    const tokenA = issueMemberSession({ workspaceId: wsA, principalId: EDITOR_A }).token
    const tokenB = issueMemberSession({ workspaceId: wsB, principalId: EDITOR_B }).token
    const tokenViewer = issueMemberSession({ workspaceId: wsA, principalId: VIEWER_A }).token

    const created = createPartyRaid({ target: 100, workspaceId: wsA })
    if (!created.ok) throw new Error('raid not created')
    const id = created.id

    const outsider = await joinRoute.POST(asMember(tokenB, `raids/${id}/join`, 'POST'), ctx(id))
    expect(outsider.status).toBe(403)
    expect(((await outsider.json()) as { code: string }).code).toBe('wrong_workspace')

    const readOnlySeat = await joinRoute.POST(
      asMember(tokenViewer, `raids/${id}/join`, 'POST'),
      ctx(id),
    )
    expect(readOnlySeat.status).toBe(403)
    expect(((await readOnlySeat.json()) as { code: string }).code).toBe('capability_missing')

    const joined = await joinRoute.POST(asMember(tokenA, `raids/${id}/join`, 'POST'), ctx(id))
    expect(joined.status).toBe(200)
    expect(((await joined.json()) as { joined: number }).joined).toBe(1)

    const left = await leaveRoute.POST(asMember(tokenA, `raids/${id}/leave`, 'POST'), ctx(id))
    expect(left.status).toBe(200)

    const outsiderLeave = await leaveRoute.POST(
      asMember(tokenB, `raids/${id}/leave`, 'POST'),
      ctx(id),
    )
    expect(outsiderLeave.status).toBe(403)
  })
})
