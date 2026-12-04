/**
 * Shared helpers for declaring MCP tools. Tool groups live in ./tools/* and
 * are concatenated into the server's registry in ./index.
 */
import type { z } from 'zod'
import type { McpToolResult } from '@learning-hub/core'
import {
  checkArgsSize,
  json,
  MAX_TOOL_ARGS_BYTES,
  oversizedArgsResult,
  type RegisteredTool,
} from '@learning-hub/core/platform-mcp-tool-kit/index'

// The registry shape, the JSON wrapper and the argument-size cap are held once, in core (spec 25).

export { checkArgsSize, json, MAX_TOOL_ARGS_BYTES, oversizedArgsResult, type RegisteredTool }

/**
 * Declare a tool: ties the zod raw shape to the handler's parsed-args type so
 * built-ins keep full typing while conforming to the registry shape (where the
 * handler receives the already-validated args object).
 */
export function tool<S extends z.ZodRawShape>(
  name: string,
  description: string,
  inputSchema: S,
  handler: (args: z.output<z.ZodObject<S>>) => McpToolResult | Promise<McpToolResult>,
): RegisteredTool {
  return {
    name,
    description,
    inputSchema,
    handler: (args) => checkArgsSize(args) ?? handler(args as z.output<z.ZodObject<S>>),
  }
}
