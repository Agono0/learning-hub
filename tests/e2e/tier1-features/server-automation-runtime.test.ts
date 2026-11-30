import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'l7-runtime-')), 'db.sqlite')

/**
 * Lane L7 runtime: an event on the core bus reaches a stored webhook endpoint (signed) and a
 * stored automation rule, through the real db, with the network and the executor injected.
 */
it('routes a bus event to a webhook endpoint and an automation rule', async () => {
  const { eventBus } = await import('../../../packages/core/src/index')
  const db = await import('../../../packages/db/src/index')
  const { setupAutomations } = await import('../../../apps/server/src/automation-runtime')
  const { automationsRepo, webhooksRepo } = db

  webhooksRepo.createEndpoint({
    workspaceId: 'local',
    url: 'https://hooks.example.com/in',
    events: ['goal.completed'],
  })
  const rule = automationsRepo.createRule({
    workspaceId: 'local',
    ownerId: 'u',
    draft: {
      name: 'Goal',
      trigger: { type: 'event', event: 'goal.completed' },
      conditions: [],
      actions: [{ type: 'send_notification', params: { title: 'Goal {{payload.goalId}}' } }],
    },
  })
  automationsRepo.setEnabled(rule.id, true)

  const sent: { url: string; sig: string | undefined }[] = []
  const titles: unknown[] = []
  const rt = setupAutomations({
    sweepMs: 3_600_000,
    send: async (q) => (sent.push({ url: q.url, sig: q.headers['x-lh-sig'] }), { status: 200 }),
    executor: async (a) => (titles.push(a.params['title']), { ok: true }),
  })
  expect(rt.subscribed).toBeGreaterThan(5)
  eventBus.emit('goal.completed', { goalId: 7 })
  await new Promise((r) => setTimeout(r, 300))
  rt.stop()
  expect(sent).toHaveLength(1)
  expect(sent[0]!.sig).toMatch(/^[0-9a-f]{64}$/)
  expect(titles).toEqual(['Goal 7'])
  expect(automationsRepo.listRuns(rule.id)[0]?.status).toBe('success')
  // After stop() the bus no longer reaches the runtime.
  eventBus.emit('goal.completed', { goalId: 8 })
  await new Promise((r) => setTimeout(r, 100))
  expect(sent).toHaveLength(1)
})
