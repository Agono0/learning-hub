/**
 * Two seats, one workspace: the planner's day documents belong to the seat that wrote them (#8197).
 *
 * `/api/planner/day-store` held one row per document name for the whole install, so a member's energy
 * fit replaced the owner's, and two workspaces shared one night guard. The row is now either the
 * install's own or one seat's, named by `(workspace_id, learner_id)`, and the scope comes from the
 * principal rather than from the request - so what these pin is that a member's write lands in their
 * own row, the owner's document is untouched, and a member who has never written a key reads the
 * owner's rather than a blank panel.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { getDb, plannerDayStore } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { makeTestMember, type TestMember } from './helpers/member-session'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-day-store-seat-')), 'r.db')

const ORIGIN = 'http://localhost:3000'

let owner: TestOwner
let editor: TestMember
let viewer: TestMember
let workspaceId: string
let route: typeof import('@/server/handlers/planner/day-store/route')

const get = (who: TestOwner) => route.GET(who.request('/api/planner/day-store'))
const put = (who: TestOwner, body: unknown) =>
  route.PUT(who.request('/api/planner/day-store', { method: 'PUT', json: body }))

const entries = async (who: TestOwner) =>
  ((await (await get(who)).json()) as { entries: { key: string; value: unknown }[] }).entries

const valueOf = async (who: TestOwner, key: string) =>
  (await entries(who)).find((entry) => entry.key === key)?.value

const rowsForKey = (key: string) =>
  getDb()
    .select()
    .from(plannerDayStore)
    .all()
    .filter((row) => row.key === key)

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  route = await import('@/server/handlers/planner/day-store/route')

  const workspaces = await import('@/server/handlers/workspaces/route')
  const created = await workspaces.POST(
    owner.request('/api/workspaces', {
      method: 'POST',
      json: { action: 'create', name: 'Shared planner' },
    }),
  )
  workspaceId = ((await created.json()) as { workspace: { id: string } }).workspace.id
  editor = await makeTestMember({ workspaceId, role: 'editor', origin: ORIGIN })
  viewer = await makeTestMember({ workspaceId, role: 'viewer', origin: ORIGIN })
})

describe("a member seat's day documents are its own", () => {
  it("keeps a member's write out of the owner's document", async () => {
    const install = { enabled: true, from: '22:00', to: '06:00' }
    const seat = { enabled: false, from: '23:00', to: '05:00' }
    expect((await put(owner, { key: 'guard', value: install })).status).toBe(200)
    expect((await put(editor, { key: 'guard', value: seat })).status).toBe(200)

    expect(await valueOf(editor, 'guard')).toEqual(seat)
    expect(await valueOf(owner, 'guard'), "a member's save replaced the owner's document").toEqual(
      install,
    )

    // Two rows, one for each seat, and neither of them overwrote the other.
    const rows = rowsForKey('guard')
    expect(rows).toHaveLength(2)
    expect(rows.find((row) => row.learnerId === null)?.value).toBe(JSON.stringify(install))
    const memberRow = rows.find((row) => row.learnerId === editor.actorId)
    expect(memberRow?.workspaceId).toBe(workspaceId)
    expect(memberRow?.value).toBe(JSON.stringify(seat))
  })

  it("answers a member who has written nothing with the owner's document, not a blank panel", async () => {
    const windows = [{ from: '09:00', to: '11:00' }]
    expect((await put(owner, { key: 'windows', value: windows })).status).toBe(200)
    expect(await valueOf(editor, 'windows')).toEqual(windows)
  })

  it('keeps a viewer reading and refuses its write on the capability', async () => {
    expect((await get(viewer)).status, 'a viewer holds content.read').toBe(200)
    const refused = await put(viewer, { key: 'windows', value: [] })
    expect(refused.status).toBe(403)
    expect(((await refused.json()) as { code?: string }).code).toBe('capability_missing')
  })
})
