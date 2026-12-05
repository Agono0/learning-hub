/**
 * Cache coherence for the split hub worker.
 *
 * With splitting on, the entry imports chunks by content-hashed name. If a browser keeps an old
 * entry while the server has moved to a new build, the entry points at chunk names that no longer
 * exist, and the first request to a lazy domain fails instead of the worker booting. So the entry
 * and its chunks are never allowed to come from different builds:
 *
 *   public/hub/worker.js            a one-line loader, `import './<stamp>/worker.js'`. The only file
 *                                   at a fixed URL. Served `no-cache`, so every worker start
 *                                   revalidates it and learns the current stamp.
 *   public/hub/<stamp>/worker.js    the real entry.
 *   public/hub/<stamp>/chunks/…     its chunks. The stamp is a hash of every emitted byte, so the
 *                                   whole directory is immutable and can be cached forever; a
 *                                   cached entry sits next to exactly the chunks it names.
 *
 * `/hub/worker.js` stays the URL lib/transport.ts constructs the Worker from, so the page side
 * needs no build id. A new build writes a new stamp directory and removes the old ones.
 *
 * Retention: a publish keeps the new stamp directory and the one before it, and prunes older ones. A
 * worker already running when a deploy lands keeps its old entry in memory and keeps asking for that
 * build's chunk names; they stay on disk for one more deploy, so its first request to a lazy domain
 * still resolves. A worker two deploys behind can still miss, and a reload fixes it. The native shell
 * ships entry and chunks in one app bundle and cannot see this mix.
 */
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const HUB_PREFIX = 'apps/web/public/hub/'
const STAMP_DIR = /^[0-9a-f]{12}$/

/** @param {{outputs: {path: string, contents: Uint8Array}[]}} bundle */
export function hubWorkerStamp(bundle) {
  const hash = createHash('sha256')
  for (const file of [...bundle.outputs].sort((a, b) => (a.path < b.path ? -1 : 1))) {
    hash.update(file.path).update('\0').update(file.contents).update('\0')
  }
  return hash.digest('hex').slice(0, 12)
}

/**
 * The files to publish, paths relative to public/hub: the loader plus the stamped entry and chunks.
 * @returns {{stamp: string, files: {path: string, contents: Uint8Array | string}[]}}
 */
export function stampedHubWorkerFiles(bundle, entryName = 'worker') {
  const stamp = hubWorkerStamp(bundle)
  const files = bundle.outputs.map((file) => ({
    path: `${stamp}/${file.path.slice(HUB_PREFIX.length)}`,
    contents: file.contents,
  }))
  files.push({ path: `${entryName}.js`, contents: `import './${stamp}/${entryName}.js'\n` })
  return { stamp, files }
}

/** Previous stamp directories kept next to the current one. */
export const KEPT_PREVIOUS_STAMPS = 1

/**
 * Write the stamped files into `hubDir`. Keeps the new stamp directory and the newest
 * KEPT_PREVIOUS_STAMPS earlier ones (by modification time), removes older ones and the legacy
 * unstamped `chunks` directory.
 */
export function writeHubWorker(hubDir, bundle, entryName = 'worker') {
  const { stamp, files } = stampedHubWorkerFiles(bundle, entryName)
  mkdirSync(hubDir, { recursive: true })
  for (const file of files) {
    const target = join(hubDir, file.path)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, file.contents)
  }
  rmSync(join(hubDir, 'chunks'), { recursive: true, force: true })
  const older = readdirSync(hubDir)
    .filter((name) => STAMP_DIR.test(name) && name !== stamp)
    .map((name) => ({ name, mtime: statSync(join(hubDir, name)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime || (a.name < b.name ? -1 : 1))
  for (const { name } of older.slice(KEPT_PREVIOUS_STAMPS)) {
    rmSync(join(hubDir, name), { recursive: true, force: true })
  }
  return stamp
}
