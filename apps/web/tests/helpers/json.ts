/**
 * Test helper: typed stand-ins for what route tests read back and call.
 *
 * `Body` is a parsed JSON response. Route tests assert on shapes the handler already validated
 * with zod, so each file reads a few nested keys; typing every body per test would copy the
 * schemas. The one loose type lives here, with this reason, instead of in every file.
 *
 * `RouteModules` is a table of imported route modules (`{ GET, POST, ... }`), each method called
 * with a `Request` and an optional context. Build one with `routes({...})`.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Body = Record<string, any>

type RouteMethod = { call(req: Request, ctx?: unknown): Promise<Response> }['call']

export type RouteModules = Record<string, Record<string, RouteMethod>>

export function routes(modules: Record<string, object>): RouteModules {
  return modules as RouteModules
}
