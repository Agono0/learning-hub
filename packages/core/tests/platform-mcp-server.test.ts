import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  listensOnNetwork,
  missingCatalogTools,
  TOOL_CATALOG,
  toolFileContainsSql,
  unknownToolResult,
} from '../src/platform-mcp-server'

const toolsDir = new URL('../../../apps/mcp/src/tools/', import.meta.url)

describe('PLAT-1019 MCP server architecture', () => {
  it('acceptance 1: no tool file carries inline SQL', () => {
    const files = readdirSync(toolsDir).filter((f) => f.endsWith('.ts'))
    expect(files.length).toBeGreaterThan(0)
    const offenders = files.filter((f) =>
      toolFileContainsSql(readFileSync(new URL(f, toolsDir), 'utf8')),
    )
    expect(offenders).toEqual([])
  })

  it('rule 4: the catalog names are the documented set', () => {
    expect(TOOL_CATALOG).toContain('idea_create')
    expect(TOOL_CATALOG).toContain('note_search')
    expect(TOOL_CATALOG).toContain('review_log')
    expect(TOOL_CATALOG).toContain('goal_woop')
    expect(TOOL_CATALOG).toContain('focus_summary')
    expect(TOOL_CATALOG).toContain('card_generate')
    expect(TOOL_CATALOG).toContain('search')
    expect(TOOL_CATALOG).toContain('fsrs_optimize')
    expect(TOOL_CATALOG).toContain('cloud_sync')
  })

  it('acceptance 2: a missing catalog tool is reported', () => {
    expect(missingCatalogTools([...TOOL_CATALOG])).toEqual([])
    expect(missingCatalogTools(['idea_create'])).toContain('note_search')
  })

  it('rule 3 / unknown tool: stdio only, and an unknown name is a tool error', () => {
    expect(listensOnNetwork()).toBe(false)
    expect(unknownToolResult('nope')).toEqual({ isError: true, text: 'unknown tool: nope' })
  })
})
