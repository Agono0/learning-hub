/**
 * The learning path and bottleneck routes (spec 05 KNW-204 to KNW-206) over a real database: the
 * page links read as prerequisites, the order of the steps, a cycle, an unknown target, and the
 * bottleneck report with a threshold.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lpath-')), 'db.sqlite')
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

it('computes a prerequisite path and the bottlenecks over the page graph', async () => {
  const workspaces = await import('@/server/handlers/workspaces/route')
  const pages = await import('@/server/handlers/pages/route')
  const path = await import('@/server/handlers/pages/learning-path/route')
  const bottlenecks = await import('@/server/handlers/pages/learning-path/bottlenecks/route')

  const w = await (
    await workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Path' }))
  ).json()
  const scope = `workspaceId=${w.workspace.id}`
  const create = async (title: string, markdown: string) =>
    (await (await pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))).json()).page

  const base = await create('Base', '# Base\n')
  const mid = await create('Mid', '# Mid\n\n[[Base]]\n')
  const target = await create('Target', '# Target\n\n[[Mid]]\n')
  await create('Side', '# Side\n\n[[Base]]\n')
  const cycleA = await create('Cycle A', '# Cycle A\n\n[[Cycle B]]\n')
  const cycleB = await create('Cycle B', '# Cycle B\n\n[[Cycle A]]\n')

  const list = await (await path.GET(req(`pages/learning-path?${scope}`))).json()
  expect(list.result).toBeNull()
  expect(list.targets.map((t: { title: string }) => t.title)).toContain('Target')

  const result = await (
    await path.GET(req(`pages/learning-path?${scope}&targetId=${target.id}`))
  ).json()
  expect(result.result.status).toBe('ok')
  expect(result.result.steps.map((s: { title: string }) => s.title)).toEqual([
    'Base',
    'Mid',
    'Target',
  ])
  expect(result.result.steps[0].position).toBe(1)
  expect(result.result.steps[0].effortMinutes).toBeNull()
  expect(result.result.skipped).toEqual([])
  expect(result.result.considered).toBe(3)

  const cycle = await (
    await path.GET(req(`pages/learning-path?${scope}&targetId=${cycleA.id}`))
  ).json()
  expect(cycle.result.status).toBe('cycle')
  expect(cycle.result.cycle).toContain(cycleB.id)

  const forbidden = await (
    await path.GET(req(`pages/learning-path?${scope}&targetId=not-a-page`))
  ).json()
  expect(forbidden.result).toEqual({ status: 'forbidden' })

  // A skill with the same name as a page gives that page a mastery record, so it is skipped.
  const { db, skills, mastery } = await import('@learning-hub/db')
  const skill = db.insert(skills).values({ name: 'Base' }).returning().get()
  db.insert(mastery).values({ skillId: skill.id, pKnown: 0.9, attempts: 4, correct: 3 }).run()
  const masteredPath = await (
    await path.GET(req(`pages/learning-path?${scope}&targetId=${target.id}`))
  ).json()
  expect(masteredPath.mastered).toBe(1)
  expect(masteredPath.result.skipped.map((s: { title: string }) => s.title)).toEqual(['Base'])
  expect(masteredPath.result.steps.map((s: { title: string }) => s.title)).toEqual([
    'Mid',
    'Target',
  ])

  // Accepting the path stores the steps with the workspace, not on the device.
  const accepted = await (
    await path.POST(
      req(`pages/learning-path?${scope}`, 'POST', { targetId: target.id, action: 'accept' }),
    )
  ).json()
  expect(accepted.accepted.status).toBe('created')
  expect(accepted.accepted.added).toBe(2)
  expect(accepted.plan.items.map((i: { conceptId: string }) => i.conceptId)).toEqual([
    mid.id,
    target.id,
  ])
  expect(accepted.plan.locked).toBe(false)

  // The stored plan comes back with the path, and accepting again adds nothing.
  const stored = await (
    await path.GET(req(`pages/learning-path?${scope}&targetId=${target.id}`))
  ).json()
  expect(stored.plan.items).toHaveLength(2)
  const again = await (
    await path.POST(
      req(`pages/learning-path?${scope}`, 'POST', { targetId: target.id, action: 'accept' }),
    )
  ).json()
  expect(again.accepted.added).toBe(0)
  expect(again.plan.items).toHaveLength(2)

  // A locked plan refuses new steps and names the reason.
  const lockedPlan = await (
    await path.POST(
      req(`pages/learning-path?${scope}`, 'POST', {
        targetId: target.id,
        action: 'lock',
        lockReason: 'exam week',
      }),
    )
  ).json()
  expect(lockedPlan.plan.locked).toBe(true)
  expect(lockedPlan.plan.lockReason).toBe('exam week')
  const refused = await (
    await path.POST(
      req(`pages/learning-path?${scope}`, 'POST', { targetId: target.id, action: 'accept' }),
    )
  ).json()
  expect(refused.accepted.status).toBe('locked')
  expect(refused.accepted.params.reason).toBe('exam week')
  const unlocked = await (
    await path.POST(
      req(`pages/learning-path?${scope}`, 'POST', { targetId: target.id, action: 'unlock' }),
    )
  ).json()
  expect(unlocked.plan.locked).toBe(false)

  // Base blocks Mid, Target and Side, so a threshold of one keeps it and drops the rest.
  const report = await (
    await bottlenecks.GET(req(`pages/learning-path/bottlenecks?${scope}&threshold=1`))
  ).json()
  expect(report.report.threshold).toBe(1)
  const row = report.report.rows.find((r: { conceptId: string }) => r.conceptId === base.id)
  expect(row.blockedCount).toBe(3)
  expect(row.unknownPrereqs).toBe(0)
  expect(report.report.cycleConcepts).toContain(cycleA.id)
  expect(report.report.rows.some((r: { conceptId: string }) => r.conceptId === mid.id)).toBe(false)
})
