/**
 * The `apprenticeship_metrics` MCP tool (spec 39.08 APT-806).
 *
 * The apprenticeship corpus had no MCP surface at all. The tool either lists the suites or scores
 * answered { promptId, optionId } pairs into the same metrics the web handler returns. An unknown
 * suite, prompt or option must come back as ok:false with the available ids, never as a score.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { cognitiveTools } from '../src/tools/cognitive'

const tool = cognitiveTools.find((t) => t.name === 'apprenticeship_metrics')

function payloadOf(result: unknown): Record<string, unknown> {
  const r = result as { content?: Array<{ text?: string }> } & Record<string, unknown>
  if (r && Array.isArray(r.content) && typeof r.content[0]?.text === 'string') {
    return JSON.parse(r.content[0].text) as Record<string, unknown>
  }
  return r as Record<string, unknown>
}

async function call(args: Record<string, unknown>): Promise<Record<string, unknown>> {
  if (!tool) throw new Error('apprenticeship_metrics is not registered')
  // A registered tool carries the raw shape, so wrap it to get a parser.
  const parsed = z.object(tool.inputSchema as unknown as z.ZodRawShape).parse(args)
  const result = await tool.handler(parsed as never)
  return payloadOf(result)
}

describe('apprenticeship_metrics tool', () => {
  it('is registered', () => {
    expect(tool).toBeDefined()
    expect(tool?.description).toContain('Cognitive Apprenticeship')
  })

  it('lists the calibrated suites with their traces and prompts, without scores', async () => {
    const body = await call({})
    expect(body.ok).toBe(true)
    const suites = body.suites as Array<Record<string, unknown>>
    expect(suites.length).toBeGreaterThan(1)
    const raft = suites.find((s) => s.suiteId === 'distributed_consensus_raft')
    expect(raft).toBeDefined()
    expect(JSON.stringify(raft)).toContain('trace_raft_step1_election')
    expect(JSON.stringify(raft)).toContain('prompt_raft_election_timeout')
    expect(JSON.stringify(raft)).not.toContain('tacitAlignmentScore')
  })

  it('scores answered pairs into the same metrics the web handler reports', async () => {
    const body = await call({
      suiteId: 'distributed_consensus_raft',
      stage: 'scaffolding',
      answers: [
        { promptId: 'prompt_raft_election_timeout', optionId: 'opt_raft_p1_shatter' },
        { promptId: 'prompt_raft_figure8_commit', optionId: 'opt_raft_p3_figure8_safety' },
      ],
      observedTraceIds: ['trace_raft_step1_election'],
    })
    expect(body.ok).toBe(true)
    const metrics = body.metrics as Record<string, unknown>
    expect(metrics.totalArticulationsAttempted).toBe(2)
    expect(metrics.meanArticulationScore).toBe(1)
    expect(metrics.extractedPrincipleCount).toBe(2)
    expect(metrics.totalAvailablePrinciples).toBe(4)
    expect(metrics.totalTracesObserved).toBe(1)
    expect(typeof metrics.participationLevel).toBe('string')
  })

  it('rejects an unknown suite with the available ids', async () => {
    const body = await call({ suiteId: 'not_a_suite' })
    expect(body.ok).toBe(false)
    expect(String(body.error)).toContain('distributed_consensus_raft')
  })

  it('rejects an unknown prompt or option instead of scoring it', async () => {
    const badPrompt = await call({
      suiteId: 'distributed_consensus_raft',
      answers: [{ promptId: 'nope', optionId: 'opt_raft_p1_shatter' }],
    })
    expect(badPrompt.ok).toBe(false)
    expect(String(badPrompt.error)).toContain('Unknown prompt')

    const badOption = await call({
      suiteId: 'distributed_consensus_raft',
      answers: [{ promptId: 'prompt_raft_election_timeout', optionId: 'nope' }],
    })
    expect(badOption.ok).toBe(false)
    expect(String(badOption.error)).toContain('Unknown option')
  })

  it('ignores an observed trace id the suite does not have rather than counting it', async () => {
    const body = await call({
      suiteId: 'distributed_consensus_raft',
      observedTraceIds: ['trace_raft_step1_election', 'trace_that_does_not_exist'],
    })
    expect((body.metrics as Record<string, unknown>).totalTracesObserved).toBe(1)
  })
})
