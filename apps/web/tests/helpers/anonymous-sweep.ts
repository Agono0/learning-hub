/**
 * The engine behind tests/every-route-refuses-anonymous.test.ts.
 *
 * It calls every exported method of a route module with a bare Request (no cookie, no key, no
 * in-process mark) and records the status and whether a principal was consulted. The principal
 * counter lives on globalThis and is incremented by the lib/auth wrapper the test file installs.
 */
export const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const
type Handler = (req: Request, ctx?: unknown) => Promise<Response>

export interface SweepEntry {
  /** The route path as app/api names it, for example `api/cards/[id]`. */
  path: string
  module: Record<string, unknown>
  /** Declared public in core PUBLIC_ROUTES: allowed to answer without a principal. */
  isPublic: boolean
}

export interface Finding {
  route: string
  method: string
  kind: 'status' | 'no-principal-consulted'
  status: number | string
}

const counter = globalThis as { __anonAuthCalls?: number }
export const resetAuthCalls = () => {
  counter.__anonAuthCalls = 0
}
export const countAuthCall = () => {
  counter.__anonAuthCalls = (counter.__anonAuthCalls ?? 0) + 1
}

export async function sweepAnonymous(
  entries: SweepEntry[],
): Promise<{ findings: Finding[]; calls: number }> {
  const findings: Finding[] = []
  let calls = 0
  for (const { path, module, isPublic } of entries) {
    const url =
      'http://localhost/' +
      path.replace(/\[\.\.\.([A-Za-z]+)\]/g, 'nothing/here').replace(/\[([A-Za-z]+)\]/g, '999999')
    const params = Object.fromEntries(
      [...path.matchAll(/\[(?:\.\.\.)?([A-Za-z]+)\]/g)].map((m) => [m[1], '999999']),
    )
    for (const method of METHODS) {
      const fn = module[method] as Handler | undefined
      if (typeof fn !== 'function') continue
      calls += 1
      resetAuthCalls()
      const init: RequestInit = { method }
      if (method !== 'GET' && method !== 'DELETE') {
        init.body = '{}'
        init.headers = { 'content-type': 'application/json' }
      }
      let status: number | string
      try {
        status = (await fn(new Request(url, init), { params: Promise.resolve(params) })).status
      } catch (error) {
        status = `threw ${String(error).slice(0, 60)}`
      }
      if (isPublic) continue
      if (status !== 401 && status !== 403) {
        findings.push({ route: path, method, kind: 'status', status })
      } else if ((counter.__anonAuthCalls ?? 0) === 0) {
        findings.push({ route: path, method, kind: 'no-principal-consulted', status })
      }
    }
  }
  return { findings, calls }
}
