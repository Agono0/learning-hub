/**
 * The AI request meter (USE-001 rule 7; ENT-003): a served request is counted, a refused or failed
 * one is not, and the cap refuses before the model is called.
 *
 * Every AI route reaches the model through `requireAI()`, which wraps the client with
 * `meteredAIClient`, so this is the one place the rule has to hold. The fake client below stands in
 * for the provider: it records whether it was called, which is how "refused before the call" is
 * proved rather than assumed.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { METERS, windowFor } from '@learning-hub/core/usage'
import type { AIClient } from '@learning-hub/core/ai'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'plan-ai-meter-')), 'ai.db')

const LIMIT = 'ai_requests_monthly'
const WORKSPACE = 'local'

let store: typeof import('@learning-hub/db')
let metering: typeof import('@/server/ai-metering')

beforeAll(async () => {
  store = await import('@learning-hub/db')
  metering = await import('@/server/ai-metering')
})

function used(): number | undefined {
  const spec = METERS.find((meter) => meter.limitKey === LIMIT)!
  const window = windowFor(
    { kind: spec.window, rollingDays: spec.rollingDays },
    'UTC',
    new Date().toISOString(),
  )
  return store.readMeter({ workspaceId: WORKSPACE, limitKey: LIMIT, windowStart: window.start })
    ?.value
}

/** A provider stand-in that counts how many times it was asked for anything. */
function fakeClient(behaviour: 'ok' | 'fail' = 'ok') {
  const state = { calls: 0 }
  const client: AIClient = {
    async generateJSON<T>(): Promise<T> {
      state.calls += 1
      if (behaviour === 'fail') throw new Error('provider refused')
      return {} as T
    },
    async generateText(): Promise<string> {
      state.calls += 1
      if (behaviour === 'fail') throw new Error('provider refused')
      return 'answer'
    },
  }
  return { client, state }
}

it('counts a request the model served', async () => {
  const { client, state } = fakeClient()
  const answer = await metering.meteredAIClient(client).generateText({ prompt: 'hello' })
  expect(answer).toBe('answer')
  expect(state.calls).toBe(1)
  expect(used()).toBe(1)
})

it('does not count a request the provider failed', async () => {
  const { client } = fakeClient('fail')
  await expect(metering.meteredAIClient(client).generateText({ prompt: 'hello' })).rejects.toThrow(
    'provider refused',
  )
  // Still one: the failed call was never served (USE-001 rule 7), so it never bills.
  expect(used()).toBe(1)
})

it('refuses at the cap before the model is called', async () => {
  // One request is the cap for this workspace, and one has been served.
  store.saveEntitlementInputs({
    workspaceId: WORKSPACE,
    planId: 'free',
    grants: [],
    restrictions: [{ key: LIMIT, value: 1, reason: 'test cap', author: 'test' }],
    resolvedAt: null,
    source: 'local-default',
  })

  const { client, state } = fakeClient()
  await expect(
    metering.meteredAIClient(client).generateText({ prompt: 'hello' }),
  ).rejects.toMatchObject({
    status: 403,
  })
  // The model was never asked, and the count did not move.
  expect(state.calls).toBe(0)
  expect(used()).toBe(1)
})
