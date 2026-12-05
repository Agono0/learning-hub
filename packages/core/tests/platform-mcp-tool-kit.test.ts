import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  checkArgsSize,
  json,
  MAX_TOOL_ARGS_BYTES,
  oversizedArgsResult,
} from '../src/platform-mcp-tool-kit'

const kitSource = readFileSync(
  new URL('../../../apps/mcp/src/tool-kit.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1020 MCP tool kit', () => {
  it('acceptance 2: a structured result is pretty-printed JSON with two spaces', () => {
    const result = json({ a: 1, b: [2] })
    const text = result.content[0]!.type === 'text' ? result.content[0]!.text : ''
    expect(text).toBe('{\n  "a": 1,\n  "b": [\n    2\n  ]\n}')
    expect(JSON.parse(text)).toEqual({ a: 1, b: [2] })
  })

  it('rule 3: an oversized call returns a tool error, never a crash', () => {
    expect(checkArgsSize({ a: 1 })).toBeNull()
    const big = { text: 'x'.repeat(MAX_TOOL_ARGS_BYTES + 10) }
    const result = checkArgsSize(big)
    expect(result?.isError).toBe(true)
    expect(result).toEqual(oversizedArgsResult(JSON.stringify(big).length))
  })

  it('rule 3: the argument cap matches the shipped kit', () => {
    expect(kitSource).not.toContain('MAX_TOOL_ARGS_BYTES = ')
    expect(kitSource).toContain("from '@learning-hub/core/platform-mcp-tool-kit/index'")
    expect(MAX_TOOL_ARGS_BYTES).toBe(1_000_000)
  })

  it('rule 1: the entry shape is core’s contract, not a local copy', () => {
    expect(kitSource).not.toContain('export type RegisteredTool = ')
    expect(kitSource).toMatch(/type RegisteredTool/)
  })
})
