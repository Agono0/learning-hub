/**
 * The automation usage route and the enable-time count cap, over HTTP (AUE-009 rules 4 to 9, ACL-001).
 *
 * Usage: the cap, window and count come from the same functions the engine enforces with, the
 * per-rule split sums to the workspace count, and a drop is listed with its rule and time. Enable:
 * the (cap+1)th switch-on is 409 with the count and cap and the rule stays off, switching off and
 * re-saving an enabled rule are never refused, and a limit table with no readable cap refuses
 * rather than reading as unlimited.
 */
import { ownerHeaders } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { automationsRepo, workspaceRunQuota } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'automations-usage-')), 'db.sqlite')

// A switch the unreadable-cap case flips: the real resolver, with the cap key taken out.
// The routes import it from `@learning-hub/db/repos/plans-usage`, the deep path the server uses, so
// that is the module the mock has to bind. Mocking the package root left the real resolver in place
// and the case passed for the wrong reason: the cap was readable all along.
const lostKey = { on: false }
vi.mock('@learning-hub/db/repos/plans-usage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@learning-hub/db/repos/plans-usage')>()
  return {
    ...actual,
    resolveWorkspaceEntitlements: (
      ...args: Parameters<typeof actual.resolveWorkspaceEntitlements>
    ) => {
      const resolved = actual.resolveWorkspaceEntitlements(...args)
      if (!lostKey.on) return resolved
      const limits = { ...resolved.set.limits }
      delete limits['automations_enabled']
      return { ...resolved, set: { ...resolved.set, limits } }
    },
  }
})

let H: {
  usage: typeof import('@/server/handlers/automations/usage/route')
  enable: typeof import('@/server/handlers/automations/[id]/enable/route')
}

const draft = (name: string) => ({
  name,
  trigger: { type: 'event', event: 'quest.completed' },
  conditions: [],
  actions: [{ type: 'send_notification', params: { title: name } }],
})
const rule = (workspaceId: string, name: string, enabled = false) => {
  const r = automationsRepo.createRule({ workspaceId, ownerId: 'u', draft: draft(name) })
  if (enabled) automationsRepo.setEnabled(r.id, true)
  return r
}
const get = (workspaceId: string) =>
  H.usage.GET(
    new Request(`http://localhost/api/automations/usage?workspaceId=${workspaceId}`, {
      headers: ownerHeaders(),
    }),
  )
const enable = (workspaceId: string, id: string, enabled: boolean) =>
  H.enable.POST(
    new Request(`http://localhost/api/automations/${id}/enable`, {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify({ workspaceId, enabled }),
    }),
    { params: Promise.resolve({ id }) },
  )

beforeAll(async () => {
  seatWorkspace('w-usage')
  seatWorkspace('w-other')
  seatWorkspace('w-cap')
  seatWorkspace('w-unreadable')
  H = {
    usage: await import('@/server/handlers/automations/usage/route'),
    enable: await import('@/server/handlers/automations/[id]/enable/route'),
  }
})

describe('GET /api/automations/usage', () => {
  it('reports used over limit, the reset, per-rule runs that sum to the count, and the drops', async () => {
    const ws = 'w-usage'
    const a = rule(ws, 'A', true)
    const b = rule(ws, 'B', true)
    rule(ws, 'C')
    const quota = workspaceRunQuota(ws)
    // Three counted runs for A, one for B. A drop is a different table and never a run.
    for (const s of ['s1', 's2', 's3'])
      automationsRepo.recordSkippedRun({ ruleId: a.id, workspaceId: ws, sourceId: s })
    automationsRepo.recordSkippedRun({ ruleId: b.id, workspaceId: ws, sourceId: 's4' })
    automationsRepo.recordRunDrop({
      workspaceId: ws,
      ruleId: b.id,
      runKey: 'drop-1',
      periodStart: quota.periodStart,
    })
    // Another workspace's runs never leak in.
    const other = rule('w-other', 'Z', true)
    automationsRepo.recordSkippedRun({ ruleId: other.id, workspaceId: 'w-other', sourceId: 'x1' })

    const res = await get(ws)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toMatchObject({
      limit: quota.limit,
      unreadable: false,
      used: 4,
      periodStart: quota.periodStart,
      resetAt: quota.resetAt,
    })
    expect(body.perRule).toHaveLength(2)
    expect(body.perRule.find((r: { ruleId: string }) => r.ruleId === a.id).runs).toBe(3)
    expect(body.perRule.reduce((n: number, r: { runs: number }) => n + r.runs, 0)).toBe(body.used)
    expect(body.drops).toEqual([
      expect.objectContaining({ ruleId: b.id, runKey: 'drop-1', code: 'over_cap' }),
    ])
    expect(body.enabled).toEqual({ count: 2, cap: 5, unreadable: false })
  })

  it('is refused without a session and needs a workspace id', async () => {
    const anon = await H.usage.GET(
      new Request('http://localhost/api/automations/usage?workspaceId=w'),
    )
    expect(anon.status).toBe(401)
    const missing = await H.usage.GET(
      new Request('http://localhost/api/automations/usage', { headers: ownerHeaders() }),
    )
    expect(missing.status).toBe(400)
  })
})

describe('POST /api/automations/:id/enable at the plan cap', () => {
  it('refuses the (cap+1)th switch-on with the count and cap, and leaves the rule off', async () => {
    const ws = 'w-cap'
    for (let i = 0; i < 5; i++) rule(ws, `on${i}`, true)
    const sixth = rule(ws, 'sixth')

    const res = await enable(ws, sixth.id, true)
    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.detail).toMatchObject({
      code: 'automation_limit',
      count: 5,
      cap: 5,
      filter: 'enabled',
    })
    expect(body.error).toMatch(/5 of 5 automations are on/)
    expect(automationsRepo.getRule(sixth.id)?.enabled).toBe(false)
  })

  it('never refuses a switch-off or a re-save of a rule that is already on, and frees the slot at once', async () => {
    const ws = 'w-cap'
    const on = automationsRepo.listRules(ws).filter((r) => r.enabled)
    expect((await enable(ws, on[0]!.id, true)).status).toBe(200)
    expect((await enable(ws, on[0]!.id, false)).status).toBe(200)
    const sixth = automationsRepo.listRules(ws).find((r) => r.name === 'sixth')!
    expect((await enable(ws, sixth.id, true)).status).toBe(200)
    expect(automationsRepo.getRule(sixth.id)?.enabled).toBe(true)
  })

  it('does not gate creating a rule, and keeps rule_limit a different refusal from automation_limit', async () => {
    const ws = 'w-cap'
    // Five enabled and the cap is five: creating another is allowed, the cap lands at the switch-on.
    expect(() => rule(ws, 'seventh')).not.toThrow()
    const seventh = automationsRepo.listRules(ws).find((r) => r.name === 'seventh')!
    const res = await enable(ws, seventh.id, true)
    expect((await res.json()).detail.code).toBe('automation_limit')
  })

  it('refuses a switch-on when the cap cannot be read, but never a switch-off', async () => {
    const ws = 'w-unreadable'
    const on = rule(ws, 'on', true)
    const off = rule(ws, 'off')
    lostKey.on = true
    try {
      const refused = await enable(ws, off.id, true)
      expect(refused.status).toBe(409)
      expect((await refused.json()).detail.code).toBe('limit_unreadable')
      expect(automationsRepo.getRule(off.id)?.enabled).toBe(false)
      expect((await enable(ws, on.id, false)).status).toBe(200)

      const usage = await (await get(ws)).json()
      expect(usage.enabled).toMatchObject({ cap: null, unreadable: true })
    } finally {
      lostKey.on = false
    }
  })
})
