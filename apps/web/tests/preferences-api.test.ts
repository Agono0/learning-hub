/**
 * /api/preferences against an isolated temp database: the settings a person carries between their
 * own devices, for a member session as much as for the owner.
 *
 * The claim these tests pin is the one the table exists for: a member's write lands in the member's
 * row and the owner's row is untouched, with no owner branch anywhere in the route. Both sessions
 * are real - the member one is issued the way invite acceptance issues it, against a seat.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-prefs-')), 'db.sqlite')

const MEMBER = 'actor-prefs-member-1'

let route: typeof import('@/server/handlers/preferences/route')
let memberCookie = ''

beforeAll(async () => {
  route = await import('@/server/handlers/preferences/route')
  const workspaces = await import('@/server/handlers/workspaces/route')
  ownerHeaders()
  const { workspace } = await (
    await workspaces.POST(
      new Request('http://localhost/api/workspaces', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...ownerHeaders() },
        body: JSON.stringify({ action: 'create', name: 'Prefs' }),
      }),
    )
  ).json()
  addPageWorkspaceMember({ workspaceId: workspace.id, principalId: MEMBER, role: 'editor' })
  memberCookie = issueMemberSession({ workspaceId: workspace.id, principalId: MEMBER }).token
})

const url = 'http://localhost/api/preferences'

const memberHeaders = () => ({
  cookie: `lh_session=${encodeURIComponent(memberCookie)}`,
  host: 'localhost',
  'sec-fetch-site': 'same-origin',
})

const call = (method: string, body?: unknown, headers = ownerHeaders()) =>
  new Request(url, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

type Prefs = { theme: string; hapticsEnabled: boolean; sidebarCollapsedGroups: string[] | null }

const read = async (headers = ownerHeaders()): Promise<Prefs> =>
  ((await (await route.GET(call('GET', undefined, headers))).json()) as { preferences: Prefs })
    .preferences

const put = (body: unknown, headers = ownerHeaders()) => route.PUT(call('PUT', body, headers))

describe('a member session', () => {
  it('reads the defaults before anything is stored', async () => {
    expect(await read(memberHeaders())).toEqual({
      theme: 'dark',
      hapticsEnabled: true,
      sidebarCollapsedGroups: null,
    })
  })

  it('writes and reads back its own preferences', async () => {
    const res = await put({ theme: 'e-ink', hapticsEnabled: false }, memberHeaders())
    expect(res.status).toBe(200)
    expect(await read(memberHeaders())).toMatchObject({ theme: 'e-ink', hapticsEnabled: false })
  })
})

describe('two actors, one table', () => {
  it("a member's write does not touch the owner's row", async () => {
    expect((await put({ theme: 'light', sidebarCollapsedGroups: ['study'] })).status).toBe(200)
    expect(await read()).toMatchObject({ theme: 'light', sidebarCollapsedGroups: ['study'] })

    const res = await put(
      { theme: 'system', sidebarCollapsedGroups: ['create'] },
      memberHeaders(),
    )
    expect(res.status).toBe(200)

    // The owner's answer is the owner's own, and the member's is the member's: neither write moved
    // the other row, and neither route branched on who was asking.
    expect(await read()).toMatchObject({ theme: 'light', sidebarCollapsedGroups: ['study'] })
    expect(await read(memberHeaders())).toMatchObject({
      theme: 'system',
      sidebarCollapsedGroups: ['create'],
    })
  })

  it('clears the collapsed groups with null', async () => {
    expect((await put({ sidebarCollapsedGroups: null }, memberHeaders())).status).toBe(200)
    expect((await read(memberHeaders())).sidebarCollapsedGroups).toBeNull()
  })
})

describe('refusals', () => {
  it('401s without a credential', async () => {
    expect((await route.GET(new Request(url))).status).toBe(401)
    expect((await route.PUT(call('PUT', { theme: 'light' }, {}))).status).toBe(401)
  })

  it('400s a patch that names nothing and one that names something unknown', async () => {
    expect((await put({})).status).toBe(400)
    expect((await put({ aiApiKey: 'sk-live' })).status).toBe(400)
    expect((await put({ theme: 'sepia' })).status).toBe(400)
  })
})
