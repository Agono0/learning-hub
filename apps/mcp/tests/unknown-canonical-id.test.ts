/**
 * #5851, MCP half: a tool whose id named nothing ran against the first canonical item.
 *
 * The REST routes answer 404 with `code: unknown_id` for an id that is not in the canonical set (see
 * apps/server/tests/unknown-canonical-id-404.test.ts). A tool has no status code, so the same refusal
 * is a throw in the same words: the tool must not answer as if the caller had named the first suite.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { advancedLearningTools } from '../src/tools/advanced-learning'

async function call(name: string, args: Record<string, unknown>): Promise<unknown> {
  const tool = advancedLearningTools.find((t) => t.name === name)
  if (!tool) throw new Error(`${name} is not registered`)
  const parsed = z.object(tool.inputSchema as unknown as z.ZodRawShape).parse(args)
  return tool.handler(parsed as never)
}

describe('an advanced-learning tool called with an id that names nothing', () => {
  it('refuses an unknown ConcepTest suite id instead of scoring the first suite', async () => {
    await expect(call('pi_evaluate_trajectory', { suiteId: 'nope' })).rejects.toThrow(
      /Unknown concep test suite: nope\. Known: .*ct-thermal-expansion-plate/,
    )
  })

  it('refuses an unknown scientific debate id instead of arguing the first debate', async () => {
    await expect(call('cer_counter_argue', { debateId: 'nope' })).rejects.toThrow(
      /Unknown scientific debate: nope\. Known: /,
    )
  })

  it('refuses an unknown skill name instead of running the first skill', async () => {
    await expect(call('skills_execute_autonomous', { skillName: 'nope', inputs: {} })).rejects.toThrow(
      /Unknown skill: nope\. Known: /,
    )
  })

  it('refuses a prototype key, which is not a skill', async () => {
    await expect(
      call('skills_execute_autonomous', { skillName: 'constructor', inputs: {} }),
    ).rejects.toThrow(/Unknown skill: constructor/)
  })

  it('still runs for an id that exists', async () => {
    const result = await call('pi_evaluate_trajectory', { suiteId: 'ct-thermal-expansion-plate' })
    expect(result).toBeDefined()
  })
})
