/**
 * The MCP tools take the same window from packages/core.
 *
 * Two sign conventions exist in the tree and the tool descriptions say which one a tool means, so
 * this pins both: `tzOffset` is `Date#getTimezoneOffset()` minutes (negative east of UTC) and
 * `tzOffsetMinutes` is east-positive.
 */
import { z } from 'zod'
import { describe, expect, it } from 'vitest'
import { cognitiveTools } from '../src/tools/cognitive'
import { contextVariabilityTools } from '../src/tools/context-variability'
import { insightsTools } from '../src/tools/insights'

type Tools = readonly { name: string; inputSchema: Record<string, unknown> }[]

/** The single field, not the whole tool input: the other fields are required and unrelated here. */
function fieldFor(tools: Tools, key: string) {
  const tool = tools.find((t) => key in t.inputSchema)
  if (!tool) throw new Error(`no tool with ${key}`)
  const shape = z.object(tool.inputSchema as z.ZodRawShape).shape
  return shape[key] as z.ZodTypeAny
}

describe('MCP tzOffset windows', () => {
  it('insights accepts UTC+13 and refuses UTC-14', () => {
    const schema = fieldFor(insightsTools, 'tzOffset')
    expect(schema.safeParse(-780).success).toBe(true)
    expect(schema.safeParse(840).success).toBe(false)
  })

  it('cognitive accepts the widest real zones and refuses past them', () => {
    const schema = fieldFor(cognitiveTools, 'tzOffset')
    expect(schema.safeParse(-840).success).toBe(true)
    expect(schema.safeParse(720).success).toBe(true)
    expect(schema.safeParse(840).success).toBe(false)
    expect(schema.safeParse(-841).success).toBe(false)
  })

  it('context-variability is east-positive and keeps that window', () => {
    const schema = fieldFor(contextVariabilityTools, 'tzOffsetMinutes')
    expect(schema.safeParse(840).success).toBe(true)
    expect(schema.safeParse(-720).success).toBe(true)
    expect(schema.safeParse(-780).success).toBe(false)
  })
})
