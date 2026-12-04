/**
 * One bundler call for the hub worker, shared by the build step and the check, so the thing that
 * ships and the thing that is verified cannot diverge.
 */
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { HUB_WORKER_ENTRY, hubWorkerAliasPlugin } from './hub-worker-aliases.mjs'

/**
 * Bundle apps/web/src/hub/worker.ts for a browser worker.
 * @returns {Promise<{contents: Uint8Array, modules: number, bytes: number}>}
 * @throws when the graph reaches a Node built-in that is not aliased, or imports a name the shim
 *         does not export — the two failures that used to surface as a dead `next build`.
 */
export async function bundleHubWorker(root) {
  const result = await build({
    entryPoints: [resolve(root, HUB_WORKER_ENTRY)],
    bundle: true,
    write: false,
    platform: 'browser',
    format: 'esm',
    plugins: [hubWorkerAliasPlugin(root)],
    define: { 'process.env.NODE_ENV': '"production"' },
    loader: { '.ts': 'ts', '.tsx': 'tsx', '.mjs': 'js' },
    tsconfig: resolve(root, 'apps/web/tsconfig.json'),
    legalComments: 'none',
    metafile: true,
    logLevel: 'silent',
  })
  const output = result.outputFiles[0]
  return {
    contents: output.contents,
    modules: Object.keys(result.metafile.inputs).length,
    bytes: output.contents.length,
  }
}
