/**
 * Next.js injects a `process` object into the browser bundle; esbuild does not. The reading
 * route's import graph pulls `next/link` and `next/navigation`, which read `process.env.*` at
 * module scope, so a bundle of that graph throws `ReferenceError: process is not defined`
 * before anything mounts. This module restores the object Next would have provided. It must be
 * the first import of any entry that pulls a Next runtime module, because module bodies run in
 * import order.
 */
type Shimmed = { process?: { env: Record<string, string | undefined>; nextTick?: unknown } }

const scope = globalThis as unknown as Shimmed

if (typeof scope.process === 'undefined') {
  scope.process = {
    env: { NODE_ENV: 'development' },
    nextTick: (fn: (...args: unknown[]) => void, ...args: unknown[]) =>
      queueMicrotask(() => fn(...args)),
  }
}
