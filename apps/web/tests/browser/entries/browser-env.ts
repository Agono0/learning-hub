/**
 * `process.env` for a browser bundle.
 *
 * The app's client graph reads `process.env.NEXT_PUBLIC_*` at module init (the transport decides
 * between the hub worker and HTTP that way), and Next replaces those references at build time. This
 * harness bundles with esbuild instead, so the reference survives into the browser and throws
 * `process is not defined` before the page mounts. Import this module FIRST from an entry: ES module
 * evaluation runs a dependency's body before the module that imports it.
 */
const host = globalThis as unknown as { process?: { env: Record<string, string | undefined> } }

host.process ??= { env: { NODE_ENV: 'development' } }
