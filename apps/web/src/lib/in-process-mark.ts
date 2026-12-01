/**
 * The in-process mark (lane L5). The native hub runs the same handlers inside the user's own
 * webview, with no network between the page and the database. A request it builds there is
 * trusted as the device owner. That trust must not be reachable from anything a network client
 * can send, so it is NOT a header, a cookie or a query value: it is membership in a module-private
 * WeakSet that only the hub worker fills.
 *
 * Two guards keep this from becoming a general bypass:
 *  - `markInProcess` throws unless it runs inside a Worker global scope, so the Node web server
 *    (and anything bundled into a route) cannot call it even by mistake.
 *  - The Node server never imports the hub worker, and a test fails if any file under
 *    `app/api` or `src/server` imports this module's `markInProcess`.
 */
const marked = new WeakSet<Request>()

function inWorkerScope(): boolean {
  const scope = (globalThis as { WorkerGlobalScope?: unknown }).WorkerGlobalScope
  return typeof scope === 'function' && globalThis instanceof (scope as new () => object)
}

/** Called by the hub worker for each request it builds from its own RPC channel. */
export function markInProcess(request: Request): Request {
  if (!inWorkerScope()) throw new Error('markInProcess is only available inside the hub worker')
  marked.add(request)
  return request
}

/** True only for a request the hub worker marked. Never reads the request's headers or URL. */
export function isInProcess(request: Request): boolean {
  return marked.has(request)
}
