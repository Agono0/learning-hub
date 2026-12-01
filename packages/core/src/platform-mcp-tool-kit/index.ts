/**
 * @file index.ts
 * @description MCP tool kit rules (spec 25, PLAT-1020).
 *
 * Pure, no I/O. `RegisteredTool` is exactly core's `McpToolContribution` (rule 1); `json` wraps any
 * value as pretty-printed 2-space JSON so every tool's structured output reads the same (rule 2);
 * input schemas are zod and a validation failure is a tool error, not a server crash (rule 3); a group
 * exporting the wrong shape fails type-check (rule 4).
 */
import type { McpToolContribution, McpToolResult } from '../plugin'

/** Registry entry shape: identical to core's contract, no fields added or removed (rule 1). */
export type RegisteredTool = McpToolContribution

/** Pretty-printed 2-space JSON text result, one wrapper for every tool (rule 2). */
export function json(value: unknown): McpToolResult {
  return { content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] }
}

/** Upper bound on one call's serialized arguments (rule 3). */
export const MAX_TOOL_ARGS_BYTES = 1_000_000

/** An invalid or oversized call returns a tool error rather than exiting the process (rule 3). */
export function oversizedArgsResult(bytes: number): McpToolResult {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify({
          ok: false,
          error: `tool arguments too large (${bytes} bytes, limit ${MAX_TOOL_ARGS_BYTES})`,
        }),
      },
    ],
    isError: true,
  }
}

/** Returns an error result when the arguments serialize past the cap, else null. */
export function checkArgsSize(args: unknown): McpToolResult | null {
  const bytes = new TextEncoder().encode(JSON.stringify(args ?? {})).byteLength
  return bytes > MAX_TOOL_ARGS_BYTES ? oversizedArgsResult(bytes) : null
}
