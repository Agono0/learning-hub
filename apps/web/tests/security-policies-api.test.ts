/**
 * The five security policies through the real workspace settings route (spec 15.4 ADX-005 with
 * 15.31, 15.40, 15.44, 15.46 and 15.20).
 *
 * What this proves: a valid policy is stored and read back, a refused value leaves the stored JSON
 * exactly as it was (atomic per policy), and a field the policy does not have is refused rather
 * than stored - a single JSON value with no per-field constraint is where a typo becomes a silent
 * default.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createWorkspace, getWorkspaceSettings, workspaceMembers } from '@learning-hub/db'
import { eq } from 'drizzle-orm'
import { makeTestOwner } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-security-policies-')), 'sec.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`
const patch = (body: unknown) => ({
  method: 'PATCH',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

let settings: typeof import('@/server/handlers/admin/settings/route')
let asOwner: Awaited<ReturnType<typeof makeTestOwner>>
const Req = (u: string, init?: RequestInit) => asOwner.request(u, init)

beforeAll(async () => {
  asOwner = await makeTestOwner({ origin: 'http://localhost' })
  settings = await import('@/server/handlers/admin/settings/route')
})

let seq = 0
async function makeWorkspace() {
  seq += 1
  const created = createWorkspace({
    name: 'Security',
    slug: `sec-api-${seq}-${Math.random().toString(36).slice(2, 6)}`,
    creatorId: `u-sec-${seq}`,
    creatorEmail: 'owner@sec.com',
    creatorLanguage: 'en',
  })
  const dbm = await import('@learning-hub/db')
  dbm
    .getDb()
    .update(workspaceMembers)
    .set({ actorId: asOwner.actorId })
    .where(eq(workspaceMembers.workspaceId, created.workspaceId))
    .run()
  const members = await readJson(
    await settings.GET(Req(url(`/api/admin/settings?workspaceId=${created.workspaceId}`))),
  )
  expect(Array.isArray(members.registry)).toBe(true)
  const list = await readJson(
    await (await import('@/server/handlers/admin/members/route')).GET(
      Req(url(`/api/admin/members?workspaceId=${created.workspaceId}`)),
    ),
  )
  const owner = (list.members as { id: string; role: string }[]).find((m) => m.role === 'owner')!
  return { workspaceId: created.workspaceId as string, ownerId: owner.id }
}

/** The stored value of one policy, read straight from the repository. */
const stored = (workspaceId: string, key: string) =>
  getWorkspaceSettings(workspaceId).find((row) => row.key === key)?.value

describe('security policies (workspace settings)', () => {
  it('stores a valid policy and reads it back', async () => {
    const { workspaceId, ownerId } = await makeWorkspace()
    const res = await settings.PATCH(
      Req(
        url('/api/admin/settings'),
        patch({
          workspaceId,
          actorId: ownerId,
          key: 'security.session',
          value: { maxAgeHours: 8 },
        }),
      ),
    )
    expect(res.status).toBe(200)
    expect(stored(workspaceId, 'security.session')).toEqual({ maxAgeHours: 8 })
    const get = await readJson(
      await settings.GET(Req(url(`/api/admin/settings?workspaceId=${workspaceId}`))),
    )
    const values = get.values as { key: string; value: unknown }[]
    expect(values.find((v) => v.key === 'security.session')?.value).toEqual({ maxAgeHours: 8 })
  })

  it('leaves the stored value byte-identical when a policy is refused', async () => {
    const { workspaceId, ownerId } = await makeWorkspace()
    await settings.PATCH(
      Req(
        url('/api/admin/settings'),
        patch({
          workspaceId,
          actorId: ownerId,
          key: 'security.twoFactor',
          value: { required: true, graceDays: 14 },
        }),
      ),
    )
    const before = JSON.stringify(stored(workspaceId, 'security.twoFactor'))
    const bad = await settings.PATCH(
      Req(
        url('/api/admin/settings'),
        patch({
          workspaceId,
          actorId: ownerId,
          key: 'security.twoFactor',
          value: { required: true, graceDays: 3 },
        }),
      ),
    )
    expect(bad.status).toBe(400)
    expect(JSON.stringify(stored(workspaceId, 'security.twoFactor'))).toBe(before)
  })

  it('refuses a field the policy does not have', async () => {
    const { workspaceId, ownerId } = await makeWorkspace()
    const res = await settings.PATCH(
      Req(
        url('/api/admin/settings'),
        patch({
          workspaceId,
          actorId: ownerId,
          key: 'security.passwordPolicy',
          value: { minLength: 12, breachCheck: true, reuseHorizon: 5, rotateEveryDays: 30 },
        }),
      ),
    )
    expect(res.status).toBe(400)
    expect((await readJson(res)).error).toMatch(/unknown field/)
    expect(stored(workspaceId, 'security.passwordPolicy')).toBeUndefined()
  })

  it('refuses an allow-list entry that is not a CIDR address', async () => {
    const { workspaceId, ownerId } = await makeWorkspace()
    const res = await settings.PATCH(
      Req(
        url('/api/admin/settings'),
        patch({
          workspaceId,
          actorId: ownerId,
          key: 'security.ipAllowlist',
          value: { entries: ['10.0.0.0/33'] },
        }),
      ),
    )
    expect(res.status).toBe(400)
    expect(stored(workspaceId, 'security.ipAllowlist')).toBeUndefined()
  })
})
